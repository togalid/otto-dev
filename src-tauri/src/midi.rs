use midir::{Ignore, MidiInput, MidiInputConnection};
use serde::Serialize;
use std::{collections::HashMap, sync::Mutex, thread, time::Duration};
use tauri::{AppHandle, Emitter, State};

#[derive(Default)]
pub struct MidiWorker(Mutex<Option<thread::JoinHandle<()>>>);

#[derive(Clone, Serialize)]
struct MidiMessage<'a> {
    port: &'a str,
    bytes: [u8; 3],
}

fn receive(app: AppHandle) {
    let Ok(discovery) = MidiInput::new("Otto MIDI input") else {
        let _ = app.emit("otto-midi-error", "MIDI機器を検出できませんでした。");
        return;
    };
    let mut connections = HashMap::<String, MidiInputConnection<String>>::new();
    let mut active = None;
    loop {
        let ports = discovery.ports();
        connections.retain(|id, _| ports.iter().any(|port| port.id() == *id));
        for port in ports {
            let id = port.id();
            if connections.contains_key(&id) {
                continue;
            }
            let Ok(mut client) = MidiInput::new("Otto") else {
                continue;
            };
            client.ignore(Ignore::All);
            let target = app.clone();
            if let Ok(connection) = client.connect(
                &port,
                "Otto MIDI input",
                move |_, bytes, port| {
                    if let [status, note, velocity] = bytes {
                        if matches!(status & 0xf0, 0x80 | 0x90 | 0xb0 | 0xe0) {
                            let _ = target.emit(
                                "otto-midi-message",
                                MidiMessage {
                                    port,
                                    bytes: [*status, *note, *velocity],
                                },
                            );
                        }
                    }
                },
                id.clone(),
            ) {
                connections.insert(id, connection);
            }
        }
        let mut ports: Vec<_> = connections.keys().cloned().collect();
        ports.sort_unstable();
        // Repeat only after subscribing or when the connected ports change.
        if active.as_ref() != Some(&ports) {
            let _ = app.emit("otto-midi-ports", &ports);
            active = Some(ports);
        }
        thread::sleep(Duration::from_millis(500));
    }
}

#[tauri::command]
pub fn desktop_connect_midi(app: AppHandle, worker: State<'_, MidiWorker>) -> Result<(), String> {
    let mut thread = worker
        .0
        .lock()
        .map_err(|_| "MIDIに接続できませんでした。")?;
    if thread.as_ref().is_none_or(|handle| handle.is_finished()) {
        *thread = Some(
            thread::Builder::new()
                .name("otto-midi".into())
                .spawn(move || receive(app))
                .map_err(|_| "MIDIに接続できませんでした。")?,
        );
    }
    Ok(())
}
