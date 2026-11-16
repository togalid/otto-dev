use regex::Regex;
use serde::Serialize;
use std::{
    fs::{self, File},
    io::{self, Read},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, LazyLock, Mutex,
    },
    thread,
    time::{Duration, Instant},
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    AppHandle, Manager, State,
};

const MAX_STEM_INPUT: usize = 20 * 1024 * 1024;
const MAX_STEM_OUTPUT: usize = 36 * 1024 * 1024;
const MAX_SAMPLE: usize = 4 * 1024 * 1024;
const STEM_NAMES: [&str; 4] = ["vocals", "drums", "bass", "other"];

static DRUM_RULES: LazyLock<[(usize, Regex, &str); 8]> = LazyLock::new(|| {
    [
        (0, "kick|bass.?drum", "キック"),
        (1, "snare", "スネア"),
        (3, "open.?h(at|h)|o(h|pen.?h)", "オープンHH"),
        (2, "hat|(?:^|[_ -])hh(?:[_ -]|$)", "ハイハット"),
        (4, "808", "808"),
        (5, "clap", "クラップ"),
        (6, "block", "ブロック"),
        (7, "perc", "パーカッション"),
    ]
    .map(|(slot, pattern, label)| {
        (
            slot,
            Regex::new(&format!("(?i){pattern}")).expect("valid drum sample pattern"),
            label,
        )
    })
});

#[derive(Serialize)]
pub struct Sample {
    id: usize,
    label: String,
    file: String,
}

#[derive(Serialize)]
pub struct DrumKit {
    id: String,
    name: String,
    samples: Vec<Sample>,
    skipped: usize,
}

fn drum_root(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .desktop_dir()
        .map(|desktop| desktop.join("Otto用素材").join("電子ドラムサンプル"))
        .map_err(|_| "デスクトップを開けませんでした。".into())
}

fn discover_drum_kits(root: &Path) -> io::Result<Vec<DrumKit>> {
    let directories = match fs::read_dir(root) {
        Ok(entries) => entries,
        Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(error),
    };

    let mut kits = Vec::new();
    for directory in directories {
        let directory = directory?;
        if !directory.file_type()?.is_dir() {
            continue;
        }
        let Ok(name) = directory.file_name().into_string() else {
            continue;
        };

        let mut files = Vec::new();
        for entry in fs::read_dir(directory.path())? {
            let entry = entry?;
            let Ok(file) = entry.file_name().into_string() else {
                continue;
            };
            if entry.file_type()?.is_file()
                && Path::new(&file)
                    .extension()
                    .and_then(|extension| extension.to_str())
                    .is_some_and(|extension| extension.eq_ignore_ascii_case("wav"))
            {
                files.push(file);
            }
        }
        files.sort();
        let skipped = files.len().saturating_sub(8);
        let mut assigned: [Option<Sample>; 8] = Default::default();
        let mut pending = Vec::new();
        for file in files {
            if let Some((id, _, label)) = DRUM_RULES
                .iter()
                .find(|(id, pattern, _)| assigned[*id].is_none() && pattern.is_match(&file))
            {
                assigned[*id] = Some(Sample {
                    id: *id,
                    label: (*label).to_owned(),
                    file,
                });
            } else {
                pending.push(file);
            }
        }

        let hat_pattern = &DRUM_RULES[3].1;
        let available = [2, 3, 4, 5, 6, 7, 0, 1]
            .into_iter()
            .filter(|id| assigned[*id].is_none())
            .collect::<Vec<_>>();
        for (id, file) in available.into_iter().zip(pending) {
            let label = if hat_pattern.is_match(&file) {
                "ハイハット2".to_owned()
            } else {
                Path::new(&file)
                    .file_stem()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .into_owned()
            };
            assigned[id] = Some(Sample { id, label, file });
        }

        let samples: Vec<_> = assigned.into_iter().flatten().collect();
        if !samples.is_empty() {
            kits.push(DrumKit {
                id: name.clone(),
                name,
                samples,
                skipped,
            });
        }
    }
    kits.sort_by(|left, right| left.name.cmp(&right.name));
    Ok(kits)
}

fn read_bounded(path: &Path, max: usize) -> io::Result<Vec<u8>> {
    let file = File::open(path)?;
    if file.metadata()?.len() > max as u64 {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "audio too large",
        ));
    }
    let mut bytes = Vec::new();
    file.take(max as u64 + 1).read_to_end(&mut bytes)?;
    if bytes.len() > max {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "audio too large",
        ));
    }
    Ok(bytes)
}

#[tauri::command]
pub async fn desktop_drum_kits(app: AppHandle) -> Result<Vec<DrumKit>, String> {
    let root = drum_root(&app)?;
    tauri::async_runtime::spawn_blocking(move || discover_drum_kits(&root))
        .await
        .map_err(|_| "ドラムキットを読み込めませんでした。".to_owned())?
        .map_err(|_| "ドラムキットを読み込めませんでした。".to_owned())
}

#[tauri::command]
pub async fn desktop_drum_sample(
    app: AppHandle,
    kit: String,
    file: String,
) -> Result<Response, String> {
    let root = drum_root(&app)?;
    let bytes = tauri::async_runtime::spawn_blocking(move || {
        let path = discover_drum_kits(&root)
            .ok()
            .and_then(|kits| kits.into_iter().find(|item| item.id == kit))
            .and_then(|found| {
                found
                    .samples
                    .into_iter()
                    .find(|sample| sample.file == file)
                    .map(|sample| root.join(found.id).join(sample.file))
            })
            .ok_or("WAVが見つかりませんでした。")?;
        let real_root = root
            .canonicalize()
            .map_err(|_| "WAVを読み込めませんでした。")?;
        let path = path
            .canonicalize()
            .map_err(|_| "WAVを読み込めませんでした。")?;
        if !path.starts_with(real_root) || !path.is_file() {
            return Err("WAVを読み込めませんでした。");
        }
        read_bounded(&path, MAX_SAMPLE).map_err(|_| "WAVを読み込めませんでした。")
    })
    .await
    .map_err(|_| "WAVを読み込めませんでした。".to_owned())??;
    Ok(Response::new(bytes))
}

#[derive(Default)]
pub struct StemJobs(Arc<Mutex<StemJobState>>);

#[derive(Default)]
struct StemJobState {
    active: Option<(u32, Arc<AtomicBool>)>,
    cancelled: Option<u32>,
}

struct StemJobGuard {
    jobs: Arc<Mutex<StemJobState>>,
    cancelled: Arc<AtomicBool>,
}

impl Drop for StemJobGuard {
    fn drop(&mut self) {
        if let Ok(mut jobs) = self.jobs.lock() {
            jobs.active = None;
        }
    }
}

impl StemJobs {
    fn start(&self, id: u32) -> Result<StemJobGuard, String> {
        let mut jobs = self.0.lock().map_err(|_| "分離を開始できませんでした。")?;
        if jobs.cancelled == Some(id) {
            jobs.cancelled = None;
            return Err("分離を中止しました。".into());
        }
        if jobs.active.is_some() {
            return Err("分離処理が実行中です。".into());
        }
        let cancelled = Arc::new(AtomicBool::new(false));
        jobs.active = Some((id, cancelled.clone()));
        Ok(StemJobGuard {
            jobs: self.0.clone(),
            cancelled,
        })
    }
}

#[tauri::command]
pub fn desktop_cancel_stems(id: u32, jobs: State<'_, StemJobs>) {
    if let Ok(mut state) = jobs.0.lock() {
        if let Some((_, flag)) = state.active.as_ref().filter(|(active, _)| *active == id) {
            flag.store(true, Ordering::Relaxed);
        } else {
            // A front-end abort may arrive before the async separation command starts.
            state.cancelled = Some(id);
        }
    }
}

#[tauri::command]
pub async fn desktop_separate_stems(
    request: Request<'_>,
    jobs: State<'_, StemJobs>,
) -> Result<Response, String> {
    let job_id = request
        .headers()
        .get("x-oto-stem-job")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.parse::<u32>().ok())
        .ok_or("分離リクエストが無効です。")?;
    let invalid_audio = "音声形式またはサイズを確認してください。";
    let wav = match request.body() {
        InvokeBody::Raw(wav) if wav.len() <= MAX_STEM_INPUT => wav.clone(),
        // Older webviews may transport ArrayBuffer as a JSON byte array.
        InvokeBody::Json(value) => value
            .as_array()
            .filter(|bytes| bytes.len() <= MAX_STEM_INPUT)
            .and_then(|bytes| {
                bytes
                    .iter()
                    .map(|byte| byte.as_u64().and_then(|byte| u8::try_from(byte).ok()))
                    .collect::<Option<Vec<_>>>()
            })
            .ok_or(invalid_audio)?,
        _ => return Err(invalid_audio.into()),
    };
    if wav.len() < 44 || &wav[0..4] != b"RIFF" || &wav[8..12] != b"WAVE" {
        return Err(invalid_audio.into());
    }
    let job = jobs.start(job_id)?;
    let bytes = tauri::async_runtime::spawn_blocking(move || run_demucs(wav, &job))
        .await
        .map_err(|_| "Stemを分離できませんでした。".to_owned())??;
    Ok(Response::new(bytes))
}

fn demucs_executable() -> PathBuf {
    if let Some(configured) = std::env::var_os("OTO_DEMUCS").filter(|value| !value.is_empty()) {
        return configured.into();
    }

    // Finder does not load shell profiles. Check common CLI installation locations.
    let mut candidates = std::env::var_os("PATH")
        .map(|value| std::env::split_paths(&value).collect::<Vec<_>>())
        .unwrap_or_default();
    if cfg!(target_os = "macos") {
        candidates.extend([
            PathBuf::from("/opt/homebrew/bin"),
            PathBuf::from("/usr/local/bin"),
        ]);
    }
    if let Some(home) = std::env::var_os("HOME") {
        candidates.push(PathBuf::from(home).join(".local/bin"));
    }
    candidates
        .iter()
        .map(|path| path.join("demucs"))
        .find(|path| path.is_file())
        .unwrap_or_else(|| PathBuf::from("demucs"))
}

fn cancel_child(child: &mut Child) {
    let _ = child.kill();
    let _ = child.wait();
}

fn run_demucs(wav: Vec<u8>, job: &StemJobGuard) -> Result<Vec<u8>, String> {
    let folder = tempfile::Builder::new()
        .prefix("oto-stems-")
        .tempdir()
        .map_err(|_| "分離用の一時フォルダを作成できませんでした。")?;
    let input = folder.path().join("clip.wav");
    fs::write(&input, wav).map_err(|_| "分離用の音声を書き込めませんでした。")?;
    let mut command = Command::new(demucs_executable());
    command
        .args([
            "-n",
            "htdemucs",
            "-d",
            "cpu",
            "--shifts",
            "0",
            "--float32",
            "--clip-mode",
            "clamp",
            "-o",
        ])
        .arg(folder.path())
        .arg(input)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    let threads = thread::available_parallelism()
        .map_or(1, |count| count.get())
        .min(4);
    for variable in ["OMP_NUM_THREADS", "MKL_NUM_THREADS"] {
        if std::env::var_os(variable).is_none_or(|value| value.is_empty()) {
            command.env(variable, threads.to_string());
        }
    }

    if job.cancelled.load(Ordering::Relaxed) {
        return Err("分離を中止しました。".into());
    }
    let mut child = command
        .spawn()
        .map_err(|_| "Demucsを起動できません。インストール先を確認してください。")?;
    let started = Instant::now();
    loop {
        if job.cancelled.load(Ordering::Relaxed) {
            cancel_child(&mut child);
            return Err("分離を中止しました。".into());
        }
        if started.elapsed() >= Duration::from_secs(300) {
            cancel_child(&mut child);
            return Err("Stem分離がタイムアウトしました。".into());
        }
        match child.try_wait() {
            Ok(Some(status)) if status.success() => break,
            Ok(Some(_)) => {
                return Err("Stemを分離できませんでした。Demucsの設定を確認してください。".into())
            }
            Ok(None) => thread::sleep(Duration::from_millis(50)),
            Err(_) => {
                cancel_child(&mut child);
                return Err("Stemの分離結果を確認できませんでした。".into());
            }
        }
    }

    pack_stems(&folder.path().join("htdemucs").join("clip"))
}

fn pack_stems(folder: &Path) -> Result<Vec<u8>, String> {
    let mut payload = Vec::new();
    for stem in STEM_NAMES {
        let bytes = read_bounded(&folder.join(format!("{stem}.wav")), MAX_STEM_OUTPUT)
            .map_err(|_| "分離したStemを読み込めませんでした。")?;
        if bytes.len() < 44 || &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"WAVE" {
            return Err("分離したStemの音声形式を確認してください。".into());
        }
        payload.extend_from_slice(&(bytes.len() as u32).to_le_bytes());
        payload.extend(bytes);
    }
    Ok(payload)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discovers_only_indexed_wav_samples() {
        let folder = tempfile::tempdir().unwrap();
        assert!(discover_drum_kits(&folder.path().join("missing"))
            .unwrap()
            .is_empty());
        let kit_folder = folder.path().join("Test");
        fs::create_dir(&kit_folder).unwrap();
        for file in [
            "01_Kick.WAV",
            "Snare.wav",
            "openHH.wav",
            "plain.wav",
            "ignore.txt",
        ] {
            fs::write(kit_folder.join(file), []).unwrap();
        }
        let kits = discover_drum_kits(folder.path()).unwrap();
        let slots: Vec<_> = kits[0]
            .samples
            .iter()
            .map(|sample| (sample.id, sample.file.as_str()))
            .collect();
        assert_eq!(
            slots,
            [
                (0, "01_Kick.WAV"),
                (1, "Snare.wav"),
                (2, "plain.wav"),
                (3, "openHH.wav")
            ]
        );
    }

    #[test]
    fn packs_stems_in_browser_decoder_order() {
        let folder = tempfile::tempdir().unwrap();
        for (index, stem) in STEM_NAMES.into_iter().enumerate() {
            let mut wav = vec![index as u8; 44];
            wav[0..4].copy_from_slice(b"RIFF");
            wav[8..12].copy_from_slice(b"WAVE");
            fs::write(folder.path().join(format!("{stem}.wav")), wav).unwrap();
        }
        let packed = pack_stems(folder.path()).unwrap();
        for (index, frame) in packed.chunks_exact(48).enumerate() {
            assert_eq!(&frame[..4], &44_u32.to_le_bytes());
            assert_eq!(frame[47], index as u8);
        }
        assert_eq!(packed.len(), 4 * 48);
    }
}
