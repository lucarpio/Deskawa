use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

use crate::config::{save_config, AppState, ShortcutsConfig};
use crate::tray::refresh_tray_menu;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShortcutAction {
    ToggleVisible,
    ToggleClickThrough,
    EmoteSmug,
    EmoteHappy,
    EmoteCrybaby,
}

pub fn sync_shortcuts(app: &AppHandle, shortcuts: &ShortcutsConfig) -> Vec<String> {
    let mut warnings = Vec::new();
    let gs = app.global_shortcut();

    let _ = gs.unregister_all();

    let state = app.state::<AppState>();
    let mut map = state.shortcut_map.lock().unwrap();
    map.clear();

    let entries = [
        ("toggleVisible", &shortcuts.toggle_visible, ShortcutAction::ToggleVisible),
        (
            "toggleClickThrough",
            &shortcuts.toggle_click_through,
            ShortcutAction::ToggleClickThrough,
        ),
        ("emoteSmug", &shortcuts.emote_smug, ShortcutAction::EmoteSmug),
        ("emoteHappy", &shortcuts.emote_happy, ShortcutAction::EmoteHappy),
        (
            "emoteCrybaby",
            &shortcuts.emote_crybaby,
            ShortcutAction::EmoteCrybaby,
        ),
    ];

    for (name, raw, action) in entries {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            continue;
        }
        match trimmed.parse::<Shortcut>() {
            Ok(shortcut) => {
                if let Err(err) = gs.register(shortcut) {
                    warnings.push(format!("{name} ({trimmed}): {err}"));
                } else {
                    map.insert(shortcut.id(), action);
                }
            }
            Err(err) => {
                warnings.push(format!("{name} ({trimmed}): {err:?}"));
            }
        }
    }

    warnings
}

pub fn handle_shortcut_event(app: &AppHandle, shortcut: &Shortcut, state: ShortcutState) {
    if state != ShortcutState::Pressed {
        return;
    }

    let action = {
        let app_state = app.state::<AppState>();
        let map = app_state.shortcut_map.lock().unwrap();
        map.get(&shortcut.id()).copied()
    };

    let Some(action) = action else {
        return;
    };

    match action {
        ShortcutAction::ToggleVisible => {
            crate::toggle_pet_visibility(app);
        }
        ShortcutAction::ToggleClickThrough => {
            let next_cfg = {
                let app_state = app.state::<AppState>();
                let mut cfg = app_state.config.lock().unwrap();
                cfg.click_through = !cfg.click_through;
                cfg.clone()
            };
            if let Some(pet) = app.get_webview_window("pet") {
                let _ = pet.set_ignore_cursor_events(next_cfg.click_through);
            }
            let _ = save_config(app, &next_cfg);
            refresh_tray_menu(app, &next_cfg);
            let _ = app.emit("config-updated", &next_cfg);
        }
        ShortcutAction::EmoteSmug => {
            let _ = app.emit_to("pet", "trigger-emote", "smug");
        }
        ShortcutAction::EmoteHappy => {
            let _ = app.emit_to("pet", "trigger-emote", "happy");
        }
        ShortcutAction::EmoteCrybaby => {
            let _ = app.emit_to("pet", "trigger-emote", "crybaby");
        }
    }
}
