mod config;
mod input_hook;
mod shortcuts;
mod tray;

use config::{load_config, save_config, AppConfig, AppState, WindowPos};
use serde::Serialize;
use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, Size, State, WindowEvent};
use tauri_plugin_autostart::ManagerExt;

const BASE_PET_WIDTH: f64 = 420.0;
const BASE_PET_HEIGHT: f64 = 360.0;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateConfigResult {
    pub config: AppConfig,
    pub shortcut_warnings: Vec<String>,
}

pub fn show_settings_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("settings") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

pub fn toggle_pet_visibility(app: &AppHandle) {
    let Some(pet) = app.get_webview_window("pet") else {
        return;
    };
    let next_visible = {
        let state = app.state::<AppState>();
        let mut vis = state.visible.lock().unwrap();
        *vis = !*vis;
        *vis
    };

    if next_visible {
        let _ = pet.show();
    } else {
        let _ = pet.hide();
    }

    let cfg = {
        let state = app.state::<AppState>();
        let guard = state.config.lock().unwrap();
        guard.clone()
    };
    tray::refresh_tray_menu(app, &cfg);
}

fn apply_pet_window_settings(app: &AppHandle, cfg: &AppConfig) {
    if let Some(pet) = app.get_webview_window("pet") {
        let w = (BASE_PET_WIDTH * cfg.scale).round();
        let h = (BASE_PET_HEIGHT * cfg.scale).round();
        let _ = pet.set_size(Size::Logical(LogicalSize::new(w, h)));
        let _ = pet.set_always_on_top(cfg.always_on_top);
        let _ = pet.set_ignore_cursor_events(cfg.click_through);
    }
}

fn position_pet_default(app: &AppHandle, cfg: &AppConfig) -> Option<WindowPos> {
    let pet = app.get_webview_window("pet")?;
    let monitor = pet
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| pet.current_monitor().ok().flatten())?;

    let scale_factor = monitor.scale_factor();
    let work_area = monitor.work_area();
    let pet_w_phys = (BASE_PET_WIDTH * cfg.scale * scale_factor).round() as i32;
    let pet_h_phys = (BASE_PET_HEIGHT * cfg.scale * scale_factor).round() as i32;

    let margin = (18.0 * scale_factor).round() as i32;
    let x = work_area.position.x + (work_area.size.width as i32) - pet_w_phys - margin;
    let y = work_area.position.y + (work_area.size.height as i32) - pet_h_phys - (4.0 * scale_factor).round() as i32;

    let _ = pet.set_position(PhysicalPosition::new(x, y));
    Some(WindowPos { x, y })
}

fn is_position_on_any_monitor(app: &AppHandle, pos: WindowPos) -> bool {
    let Ok(monitors) = app.available_monitors() else {
        return true;
    };
    if monitors.is_empty() {
        return true;
    }
    monitors.iter().any(|m| {
        let mp = m.position();
        let ms = m.size();
        let left = mp.x - 160;
        let top = mp.y - 120;
        let right = mp.x + ms.width as i32 - 40;
        let bottom = mp.y + ms.height as i32 - 40;
        pos.x >= left && pos.x <= right && pos.y >= top && pos.y <= bottom
    })
}

#[tauri::command]
fn get_config(state: State<AppState>) -> AppConfig {
    let cfg = state.config.lock().unwrap();
    cfg.clone()
}

#[tauri::command]
fn update_config(
    app: AppHandle,
    state: State<AppState>,
    patch: AppConfig,
) -> Result<UpdateConfigResult, String> {
    let next_cfg = patch.sanitized();
    let (prev_shortcuts, prev_autostart, prev_pos) = {
        let mut guard = state.config.lock().unwrap();
        let prev_shortcuts = guard.shortcuts.clone();
        let prev_autostart = guard.autostart;
        let prev_pos = guard.window_position;
        let mut merged = next_cfg;
        if merged.window_position.is_none() {
            merged.window_position = prev_pos;
        }
        *guard = merged.clone();
        (prev_shortcuts, prev_autostart, merged)
    };

    let mut cfg_to_save = prev_pos;

    apply_pet_window_settings(&app, &cfg_to_save);

    if cfg_to_save.autostart != prev_autostart {
        let autolaunch = app.autolaunch();
        let res = if cfg_to_save.autostart {
            autolaunch.enable()
        } else {
            autolaunch.disable()
        };
        if let Err(err) = res {
            eprintln!("[deskawa] autostart toggle error: {err}");
            cfg_to_save.autostart = prev_autostart;
            let mut guard = state.config.lock().unwrap();
            guard.autostart = prev_autostart;
        }
    }

    let shortcut_warnings = if cfg_to_save.shortcuts != prev_shortcuts {
        shortcuts::sync_shortcuts(&app, &cfg_to_save.shortcuts)
    } else {
        Vec::new()
    };

    save_config(&app, &cfg_to_save)?;
    tray::refresh_tray_menu(&app, &cfg_to_save);
    let _ = app.emit("config-updated", &cfg_to_save);

    Ok(UpdateConfigResult {
        config: cfg_to_save,
        shortcut_warnings,
    })
}

#[tauri::command]
fn save_window_position(app: AppHandle, state: State<AppState>, x: i32, y: i32) -> Result<(), String> {
    let cfg_clone = {
        let mut guard = state.config.lock().unwrap();
        guard.window_position = Some(WindowPos { x, y });
        guard.clone()
    };
    save_config(&app, &cfg_clone)
}

#[tauri::command]
fn reset_window_position(app: AppHandle, state: State<AppState>) -> Result<AppConfig, String> {
    let current = {
        let guard = state.config.lock().unwrap();
        guard.clone()
    };
    let pos = position_pet_default(&app, &current);
    let updated = {
        let mut guard = state.config.lock().unwrap();
        guard.window_position = pos;
        guard.clone()
    };
    save_config(&app, &updated)?;
    let _ = app.emit("config-updated", &updated);
    Ok(updated)
}

#[tauri::command]
fn open_settings_window(app: AppHandle) {
    show_settings_window(&app);
}

#[tauri::command]
fn trigger_emote(app: AppHandle, emote: String) {
    let _ = app.emit_to("pet", "trigger-emote", emote);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    shortcuts::handle_shortcut_event(app, shortcut, event.state);
                })
                .build(),
        )
        .setup(|app| {
            let handle = app.handle().clone();
            let mut cfg = load_config(&handle);

            if let Ok(enabled) = handle.autolaunch().is_enabled() {
                cfg.autostart = enabled;
            }

            app.manage(AppState::new(cfg.clone()));

            apply_pet_window_settings(&handle, &cfg);

            if let Some(pet) = handle.get_webview_window("pet") {
                if let Some(pos) = cfg.window_position.filter(|p| is_position_on_any_monitor(&handle, *p)) {
                    let _ = pet.set_position(PhysicalPosition::new(pos.x, pos.y));
                } else if let Some(default_pos) = position_pet_default(&handle, &cfg) {
                    cfg.window_position = Some(default_pos);
                    let state = handle.state::<AppState>();
                    let mut guard = state.config.lock().unwrap();
                    guard.window_position = Some(default_pos);
                    let _ = save_config(&handle, &guard);
                }
            }

            if let Some(settings_win) = handle.get_webview_window("settings") {
                let win_clone = settings_win.clone();
                settings_win.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = win_clone.hide();
                    }
                });
            }

            tray::setup_tray(&handle, &cfg)?;
            let warnings = shortcuts::sync_shortcuts(&handle, &cfg.shortcuts);
            if !warnings.is_empty() {
                eprintln!("[deskawa] Shortcut registration warnings: {:?}", warnings);
            }

            input_hook::start_input_hook(handle);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_config,
            update_config,
            save_window_position,
            reset_window_position,
            open_settings_window,
            trigger_emote,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Deskawa");
}
