use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager,
};

use crate::config::{save_config, AppConfig, AppState};

struct TrayLabels {
    toggle_visible: &'static str,
    click_through: &'static str,
    always_on_top: &'static str,
    mirror: &'static str,
    emote_smug: &'static str,
    emote_happy: &'static str,
    emote_crybaby: &'static str,
    settings: &'static str,
    quit: &'static str,
}

fn labels_for(lang: &str) -> TrayLabels {
    if lang == "en" {
        TrayLabels {
            toggle_visible: "Show / Hide Momonga",
            click_through: "Click-through (mouse passthrough)",
            always_on_top: "Always on top",
            mirror: "Mirror horizontally",
            emote_smug: "Expression: Smug (Default)",
            emote_happy: "Expression: Happy",
            emote_crybaby: "Expression: Teary-eyed",
            settings: "Settings...",
            quit: "Quit Deskawa",
        }
    } else {
        TrayLabels {
            toggle_visible: "Mostrar / Ocultar Momonga",
            click_through: "Penetración de mouse (click-through)",
            always_on_top: "Siempre visible",
            mirror: "Modo espejo horizontal",
            emote_smug: "Expresión: Presumido (Normal)",
            emote_happy: "Expresión: Feliz",
            emote_crybaby: "Expresión: Ojitos llorosos",
            settings: "Ajustes...",
            quit: "Salir de Deskawa",
        }
    }
}

fn build_tray_menu(app: &AppHandle, cfg: &AppConfig, is_visible: bool) -> tauri::Result<Menu<tauri::Wry>> {
    let l = labels_for(&cfg.language);

    let toggle_visible = CheckMenuItem::with_id(app, "toggle_visible", l.toggle_visible, true, is_visible, None::<&str>)?;
    let click_through = CheckMenuItem::with_id(app, "toggle_click_through", l.click_through, true, cfg.click_through, None::<&str>)?;
    let always_on_top = CheckMenuItem::with_id(app, "toggle_always_on_top", l.always_on_top, true, cfg.always_on_top, None::<&str>)?;
    let mirror = CheckMenuItem::with_id(app, "toggle_mirror", l.mirror, true, cfg.mirror, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;

    let emote_smug = MenuItem::with_id(app, "emote_smug", l.emote_smug, true, None::<&str>)?;
    let emote_happy = MenuItem::with_id(app, "emote_happy", l.emote_happy, true, None::<&str>)?;
    let emote_crybaby = MenuItem::with_id(app, "emote_crybaby", l.emote_crybaby, true, None::<&str>)?;
    let sep2 = PredefinedMenuItem::separator(app)?;

    let open_settings = MenuItem::with_id(app, "open_settings", l.settings, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", l.quit, true, None::<&str>)?;

    Menu::with_items(
        app,
        &[
            &toggle_visible,
            &click_through,
            &always_on_top,
            &mirror,
            &sep1,
            &emote_smug,
            &emote_happy,
            &emote_crybaby,
            &sep2,
            &open_settings,
            &quit,
        ],
    )
}

pub fn setup_tray(app: &AppHandle, cfg: &AppConfig) -> tauri::Result<()> {
    let is_visible = {
        let state = app.state::<AppState>();
        let v = *state.visible.lock().unwrap();
        v
    };
    let menu = build_tray_menu(app, cfg, is_visible)?;

    let mut builder = TrayIconBuilder::with_id("main-tray")
        .tooltip("Deskawa — Momonga")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                crate::show_settings_window(tray.app_handle());
            }
        })
        .on_menu_event(|app, event| match event.id().as_ref() {
            "toggle_visible" => {
                crate::toggle_pet_visibility(app);
            }
            "toggle_click_through" => {
                mutate_cfg(app, |cfg| cfg.click_through = !cfg.click_through);
            }
            "toggle_always_on_top" => {
                mutate_cfg(app, |cfg| cfg.always_on_top = !cfg.always_on_top);
            }
            "toggle_mirror" => {
                mutate_cfg(app, |cfg| cfg.mirror = !cfg.mirror);
            }
            "emote_smug" => {
                let _ = app.emit_to("pet", "trigger-emote", "smug");
            }
            "emote_happy" => {
                let _ = app.emit_to("pet", "trigger-emote", "happy");
            }
            "emote_crybaby" => {
                let _ = app.emit_to("pet", "trigger-emote", "crybaby");
            }
            "open_settings" => {
                crate::show_settings_window(app);
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder.build(app)?;
    Ok(())
}

fn mutate_cfg<F: FnOnce(&mut AppConfig)>(app: &AppHandle, mutator: F) {
    let next_cfg = {
        let state = app.state::<AppState>();
        let mut cfg = state.config.lock().unwrap();
        mutator(&mut cfg);
        cfg.clone()
    };

    if let Some(pet) = app.get_webview_window("pet") {
        let _ = pet.set_ignore_cursor_events(next_cfg.click_through);
        let _ = pet.set_always_on_top(next_cfg.always_on_top);
    }

    let _ = save_config(app, &next_cfg);
    refresh_tray_menu(app, &next_cfg);
    let _ = app.emit("config-updated", &next_cfg);
}

pub fn refresh_tray_menu(app: &AppHandle, cfg: &AppConfig) {
    let is_visible = {
        let state = app.state::<AppState>();
        let v = *state.visible.lock().unwrap();
        v
    };
    if let Some(tray) = app.tray_by_id("main-tray") {
        if let Ok(menu) = build_tray_menu(app, cfg, is_visible) {
            let _ = tray.set_menu(Some(menu));
        }
    }
}
