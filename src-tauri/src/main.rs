#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod midi;
mod studio;

#[tauri::command]
fn desktop_restart(app: tauri::AppHandle) {
    app.request_restart();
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
