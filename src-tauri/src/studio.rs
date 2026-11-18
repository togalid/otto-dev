use serde::Serialize;
use std::{
    borrow::Cow,
    fs::{self, File, OpenOptions},
    io::{self, Read, Write},
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    AppHandle, Manager, State,
};
use tauri_plugin_dialog::DialogExt;

const LAST_FOLDER: &str = "studio-folder";
const SONG_LIMIT: usize = 16 * 1024 * 1024;
const AUDIO_LIMIT: usize = 100 * 1024 * 1024;

#[derive(Clone)]
struct Folder {
    id: u32,
    path: PathBuf,
}

#[derive(Serialize)]
pub struct FolderHandle {
    id: u32,
    name: String,
}

impl Folder {
    fn handle(&self) -> FolderHandle {
        FolderHandle {
            id: self.id,
            name: self
                .path
                .file_name()
                .unwrap_or(self.path.as_os_str())
                .to_string_lossy()
                .into_owned(),
        }
    }
}

#[derive(Default)]
struct Folders {
    next_id: u32,
    active: Option<Folder>,
    candidate: Option<Folder>,
}

impl Folders {
    fn register(&mut self, path: PathBuf) -> Folder {
        if let Some(folder) = [&self.active, &self.candidate]
            .into_iter()
            .flatten()
            .find(|folder| folder.path == path)
        {
            return folder.clone();
        }
        self.next_id += 1;
        Folder {
            id: self.next_id,
            path,
        }
    }

    fn get(&self, id: u32) -> Result<&Folder, String> {
        [&self.active, &self.candidate]
            .into_iter()
            .flatten()
            .find(|folder| folder.id == id)
            .ok_or_else(|| "InvalidStudioFolder".into())
    }
}

/// The webview only receives IDs. Paths come from the OS dialog or app-private settings.
#[derive(Default)]
pub struct StudioFolders(Mutex<Folders>);

impl StudioFolders {
    fn directory(&self, id: u32) -> Result<PathBuf, String> {
        let path = self.lock_folders()?.get(id)?.path.clone();
        if fs::canonicalize(&path).map_err(io_error)? != path || !path.is_dir() {
            return Err("InvalidStudioFolder".into());
        }
        Ok(path)
    }

    fn lock_folders(&self) -> Result<std::sync::MutexGuard<'_, Folders>, String> {
        self.0.lock().map_err(|_| "StudioFolderState".into())
    }
}

fn io_error(error: io::Error) -> String {
    match error.kind() {
        io::ErrorKind::NotFound => "NotFoundError",
        io::ErrorKind::PermissionDenied => "NotAllowedError",
        _ => "StudioFileError",
    }
    .into()
}

fn settings_file(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|directory| directory.join(LAST_FOLDER))
        .map_err(|_| "StudioAppData".into())
}

#[tauri::command]
pub async fn studio_folder_pick(
    app: AppHandle,
    folders: State<'_, StudioFolders>,
) -> Result<Option<FolderHandle>, String> {
    let Some(selected) = app.dialog().file().blocking_pick_folder() else {
        return Ok(None);
    };
    let path = selected.into_path().map_err(|_| "InvalidStudioFolder")?;
    if !path.is_dir() {
        return Err("InvalidStudioFolder".into());
    }
    let mut state = folders.lock_folders()?;
    let folder = state.register(fs::canonicalize(path).map_err(io_error)?);
    if state
        .active
        .as_ref()
        .is_none_or(|active| active.id != folder.id)
    {
        state.candidate = Some(folder.clone());
    }
    Ok(Some(folder.handle()))
}

#[tauri::command]
pub fn studio_folder_current(
    app: AppHandle,
    folders: State<'_, StudioFolders>,
) -> Result<Option<FolderHandle>, String> {
    let mut state = folders.lock_folders()?;
    if let Some(folder) = &state.active {
        return Ok(Some(folder.handle()));
    }
    let path = match fs::read_to_string(settings_file(&app)?) {
        Ok(path) => PathBuf::from(path),
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(io_error(error)),
    };
    if !path.is_absolute() || !path.is_dir() {
        return Ok(None);
    }
    // The saved path is canonical. A replacement symlink doesn't grant access to its target.
    if fs::canonicalize(&path).map_err(io_error)? != path {
        return Ok(None);
    }
    let folder = state.register(path);
    let handle = folder.handle();
    state.active = Some(folder);
    Ok(Some(handle))
}

#[tauri::command]
pub fn studio_folder_remember(
    app: AppHandle,
    folders: State<'_, StudioFolders>,
    folder: u32,
) -> Result<(), String> {
    let mut state = folders.lock_folders()?;
    let selection = state.get(folder)?.clone();
    let setting = settings_file(&app)?;
    let parent = setting.parent().ok_or("StudioAppData")?;
    let serialized = selection.path.to_str().ok_or("InvalidStudioFolder")?;
    fs::create_dir_all(parent).map_err(io_error)?;
    atomic_write(&setting, serialized.as_bytes()).map_err(io_error)?;
    state.active = Some(selection);
    state.candidate = None;
    Ok(())
}

#[tauri::command]
pub fn studio_folder_access(folders: State<'_, StudioFolders>, folder: u32) -> bool {
    folders
        .directory(folder)
        .is_ok_and(|path| fs::read_dir(path).is_ok())
}

fn filename_limit(name: &str) -> Option<usize> {
    if name == ".oto-studio.json" {
        return Some(SONG_LIMIT);
    }
    let (id, limit) = name
        .strip_suffix(".oto-song.json")
        .map(|id| (id, SONG_LIMIT))
        .or_else(|| name.strip_suffix(".oto-audio").map(|id| (id, AUDIO_LIMIT)))?;
    (id.len() == 36
        && id
            .bytes()
            .all(|byte| byte.is_ascii_hexdigit() && !byte.is_ascii_uppercase() || byte == b'-'))
    .then_some(limit)
}

fn studio_file(
    folders: &StudioFolders,
    folder: u32,
    name: &str,
) -> Result<(PathBuf, usize), String> {
    let limit = filename_limit(name).ok_or("InvalidStudioFilename")?;
    let path = folders.directory(folder)?.join(name);
    match fs::symlink_metadata(&path) {
        Ok(metadata) if !metadata.is_file() => Err("InvalidStudioFile".into()),
        Ok(_) => Ok((path, limit)),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok((path, limit)),
        Err(error) => Err(io_error(error)),
    }
}

#[tauri::command]
pub async fn studio_files_list(
    folders: State<'_, StudioFolders>,
    folder: u32,
) -> Result<Vec<String>, String> {
    let mut names = Vec::new();
    for entry in fs::read_dir(folders.directory(folder)?).map_err(io_error)? {
        let entry = entry.map_err(io_error)?;
        if let Ok(name) = entry.file_name().into_string() {
            if filename_limit(&name).is_some() && entry.file_type().map_err(io_error)?.is_file() {
                names.push(name);
            }
        }
    }
    Ok(names)
}

fn read_bounded(path: &Path, limit: usize) -> io::Result<Vec<u8>> {
    let mut options = OpenOptions::new();
    options.read(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.custom_flags(libc::O_NOFOLLOW | libc::O_NONBLOCK);
    }
    let file = options.open(path)?;
    let meta = file.metadata()?;
    if !meta.is_file() || meta.len() > limit as u64 {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "Invalid studio file",
        ));
    }
    let mut bytes = Vec::with_capacity(meta.len() as usize);
    file.take(limit as u64 + 1).read_to_end(&mut bytes)?;
    if bytes.len() > limit {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "Studio file too large",
        ));
    }
    Ok(bytes)
}

#[tauri::command]
pub async fn studio_file_read(
    folders: State<'_, StudioFolders>,
    folder: u32,
    name: String,
) -> Result<Response, String> {
    let (path, limit) = studio_file(&folders, folder, &name)?;
    read_bounded(&path, limit)
        .map(Response::new)
        .map_err(io_error)
}

fn atomic_write(path: &Path, data: &[u8]) -> io::Result<File> {
    let parent = path.parent().ok_or(io::ErrorKind::InvalidInput)?;
    let mut temporary = tempfile::NamedTempFile::new_in(parent)?;
    temporary.write_all(data)?;
    temporary.as_file().sync_all()?;
    temporary.persist(path).map_err(|error| error.error)
}

#[tauri::command]
pub async fn studio_file_write(
    folders: State<'_, StudioFolders>,
    request: Request<'_>,
) -> Result<(), String> {
    let folder = request
        .headers()
        .get("x-oto-studio-folder")
        .and_then(|header| header.to_str().ok())
        .and_then(|id| id.parse().ok())
        .ok_or("InvalidStudioFolder")?;
    let name = request
        .headers()
        .get("x-oto-studio-name")
        .and_then(|header| header.to_str().ok())
        .ok_or("InvalidStudioFilename")?;
    let (path, limit) = studio_file(&folders, folder, name)?;
    let bytes = binary_body(request.body(), limit)?;
    atomic_write(&path, &bytes).map_err(io_error)?;
    Ok(())
}

fn binary_body(body: &InvokeBody, limit: usize) -> Result<Cow<'_, [u8]>, String> {
    let bytes = match body {
        InvokeBody::Raw(bytes) if bytes.len() <= limit => Cow::Borrowed(bytes.as_slice()),
        // Tauri's postMessage fallback represents a binary payload as a JSON byte array.
        InvokeBody::Json(serde_json::Value::Array(bytes)) if bytes.len() <= limit => Cow::Owned(
            bytes
                .iter()
                .map(|byte| {
                    byte.as_u64()
                        .and_then(|value| u8::try_from(value).ok())
                        .ok_or("InvalidStudioBody")
                })
                .collect::<Result<Vec<_>, _>>()?,
        ),
        InvokeBody::Raw(_) | InvokeBody::Json(serde_json::Value::Array(_)) => {
            return Err("StudioFileTooLarge".into());
        }
        InvokeBody::Json(_) => return Err("InvalidStudioBody".into()),
    };
    Ok(bytes)
}

#[tauri::command]
pub async fn studio_suno_save_wav(app: AppHandle, request: Request<'_>) -> Result<bool, String> {
    let data = binary_body(request.body(), AUDIO_LIMIT)?;
    if data.len() < 44 || &data[..4] != b"RIFF" || &data[8..12] != b"WAVE" {
        return Err("WAVを読み込めませんでした。".into());
    }
    let Some(selected) = app
        .dialog()
        .file()
        .add_filter("WAV", &["wav"])
        .set_file_name("OttoStudio.wav")
        .blocking_save_file()
    else {
        return Ok(false);
    };
    let path = selected
        .into_path()
        .map_err(|_| "保存先を開けませんでした。")?;
    atomic_write(&path, &data).map_err(|_| "WAVを保存できませんでした。")?;
    Ok(true)
}

#[tauri::command]
pub fn studio_suno_open_guide() -> Result<(), String> {
    const GUIDE: &str = "https://suno.com/mcp";
    #[cfg(target_os = "macos")]
    let mut command = std::process::Command::new("open");
    #[cfg(target_os = "windows")]
    let mut command = {
        let mut command = std::process::Command::new("rundll32");
        command.arg("url.dll,FileProtocolHandler");
        command
    };
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    let mut command = std::process::Command::new("xdg-open");
    command.arg(GUIDE).spawn().map_err(io_error)?;
    Ok(())
}

#[tauri::command]
pub fn studio_file_remove(
    folders: State<'_, StudioFolders>,
    folder: u32,
    name: String,
) -> Result<(), String> {
    let (path, _) = studio_file(&folders, folder, &name)?;
    fs::remove_file(path).map_err(io_error)
}

#[cfg(test)]
mod tests {
    use super::*;

    const SONG: &str = "01234567-0123-4567-89ab-0123456789ab.oto-song.json";

    #[test]
    fn allows_only_studio_file_names() {
        assert_eq!(filename_limit(SONG), Some(SONG_LIMIT));
        assert_eq!(filename_limit(".oto-studio.json"), Some(SONG_LIMIT));
        assert_eq!(filename_limit(&format!("../{SONG}")), None);
        assert_eq!(filename_limit("unrelated.txt"), None);
    }

    #[test]
    fn folder_candidates_do_not_revoke_the_current_folder() {
        let mut state = Folders::default();
        let current = state.register(PathBuf::from("/current"));
        state.active = Some(current.clone());
        let pending = state.register(PathBuf::from("/pending"));
        state.candidate = Some(pending.clone());
        assert_ne!(current.id, pending.id);
        assert_eq!(state.register(current.path.clone()).id, current.id);
        assert_eq!(state.get(current.id).unwrap().path, current.path);
    }

    #[test]
    fn bounded_read_and_atomic_replace_round_trip() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join(SONG);
        atomic_write(&path, b"old").unwrap();
        atomic_write(&path, b"new record").unwrap();
        assert_eq!(read_bounded(&path, 16).unwrap(), b"new record");
        assert!(read_bounded(&path, 4).is_err());
    }

    #[cfg(unix)]
    #[test]
    fn refuses_linked_song_files() {
        let directory = tempfile::tempdir().unwrap();
        let root = fs::canonicalize(directory.path()).unwrap();
        let folders = StudioFolders::default();
        let registered = folders.lock_folders().unwrap().register(root.clone());
        folders.lock_folders().unwrap().active = Some(registered.clone());
        let outside = tempfile::NamedTempFile::new().unwrap();
        std::os::unix::fs::symlink(outside.path(), root.join(SONG)).unwrap();
        assert!(studio_file(&folders, registered.id, SONG).is_err());
    }
}

#[tauri::command]
pub async fn studio_save_midi(app: AppHandle, name: String, data: Vec<u8>) -> Result<bool, String> {
    let zip = name.ends_with(".zip") && data.starts_with(b"PK\x03\x04");
    let midi = name.ends_with(".mid") && data.starts_with(b"MThd");
    if data.len() < 26 || data.len() > 16 * 1024 * 1024 || !(midi || zip) {
        return Err("MIDI を読み込めませんでした。".into());
    }
    let picker = app.dialog().file();
    let picker = if zip {
        picker.add_filter("ZIP", &["zip"])
    } else {
        picker.add_filter("MIDI", &["mid"])
    };
    let Some(selected) = picker.set_file_name(name).blocking_save_file() else {
        return Ok(false);
    };
    let path = selected
        .into_path()
        .map_err(|_| "保存先を開けませんでした。")?;
    atomic_write(&path, &data).map_err(|_| "MIDI を保存できませんでした。")?;
    Ok(true)
}
