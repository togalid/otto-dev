#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod midi;
mod studio;

#[cfg(target_os = "macos")]
fn rebuild_studio(project: &std::path::Path) -> Result<std::path::PathBuf, String> {
    if !project.join("package.json").is_file()
        || !project.join("src-tauri/tauri.conf.json").is_file()
    {
        return Err("OttoStudioのソースが見つかりません。".into());
    }
    let output = std::process::Command::new("/bin/zsh")
        .args(["-lc", "npm run desktop:build -- --bundles app"])
        .current_dir(project)
        .output()
        .map_err(|error| format!("ビルドを開始できませんでした: {error}"))?;
    if !output.status.success() {
        let error = String::from_utf8_lossy(&output.stderr);
        let lines = error
            .lines()
            .rev()
            .take(8)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect::<Vec<_>>()
            .join("\n");
        return Err(format!("ビルドに失敗しました。\n{lines}"));
    }
    let bundle = project.join("src-tauri/target/release/bundle/macos/OttoStudio.app");
    if !bundle.join("Contents/MacOS/otto-desktop").is_file() {
        return Err("ビルドしたOttoStudioが見つかりません。".into());
    }
    Ok(bundle)
}

#[tauri::command]
async fn desktop_restart(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let project = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .ok_or("ソースフォルダが見つかりません。")?
            .to_path_buf();
        let bundle = tauri::async_runtime::spawn_blocking(move || rebuild_studio(&project))
            .await
            .map_err(|error| format!("ビルド処理が中断されました: {error}"))??;
        let status = std::process::Command::new("/usr/bin/open")
            .arg("-n")
            .arg(&bundle)
            .status()
            .map_err(|error| format!("ビルドしたアプリを起動できませんでした: {error}"))?;
        if !status.success() {
            return Err("ビルドしたアプリを起動できませんでした。".into());
        }
        app.exit(0);
        Ok(())
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = app;
        Err("この環境では再ビルドによる再起動に対応していません。".into())
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(studio::StudioFolders::default())
        .manage(audio::StemJobs::default())
        .manage(midi::MidiWorker::default())
        .invoke_handler(tauri::generate_handler![
            studio::studio_folder_pick,
            studio::studio_folder_current,
            studio::studio_folder_remember,
            studio::studio_folder_access,
            studio::studio_files_list,
            studio::studio_file_read,
            studio::studio_file_write,
            studio::studio_file_remove,
            studio::studio_suno_save_wav,
            studio::studio_save_midi,
            studio::studio_suno_open_guide,
            audio::desktop_drum_kits,
            audio::desktop_drum_sample,
            audio::desktop_separate_stems,
            audio::desktop_cancel_stems,
            midi::desktop_connect_midi,
            desktop_restart,
        ])
        .run(tauri::generate_context!())
        .expect("failed to launch OttoStudio");
}

#[cfg(all(test, target_os = "macos"))]
mod restart_tests {
    use super::rebuild_studio;

    #[test]
    fn missing_source_reports_error_without_launching() {
        let directory = tempfile::tempdir().unwrap();
        assert!(rebuild_studio(directory.path())
            .unwrap_err()
            .contains("ソース"));
    }
}
