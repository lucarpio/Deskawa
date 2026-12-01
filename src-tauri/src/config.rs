use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

use crate::shortcuts::ShortcutAction;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct PropsConfig {
    pub rice_bowl: bool,
    pub yellow_cushion: bool,
    pub sakura_petals: bool,
}

impl Default for PropsConfig {
    fn default() -> Self {
        Self {
            rice_bowl: false,
            yellow_cushion: false,
            sakura_petals: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct SoundConfig {
    pub enabled: bool,
    pub volume: f64,
}

impl Default for SoundConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            volume: 0.45,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct ShortcutsConfig {
    pub toggle_visible: String,
    pub toggle_click_through: String,
    pub emote_smug: String,
    pub emote_happy: String,
    pub emote_crybaby: String,
}

impl Default for ShortcutsConfig {
    fn default() -> Self {
        Self {
            toggle_visible: "Ctrl+Shift+M".to_string(),
            toggle_click_through: "Ctrl+Shift+P".to_string(),
            emote_smug: "Ctrl+Alt+1".to_string(),
            emote_happy: "Ctrl+Alt+2".to_string(),
            emote_crybaby: "Ctrl+Alt+3".to_string(),
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WindowPos {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(default, rename_all = "camelCase")]
pub struct AppConfig {
    pub language: String,
    pub character_id: String,
    pub scale: f64,
    pub opacity: f64,
    pub mirror: bool,
    pub always_on_top: bool,
    pub click_through: bool,
    pub autostart: bool,
    pub paw_mode: String,
    pub palette: String,
    pub props: PropsConfig,
    pub sound: SoundConfig,
    pub shortcuts: ShortcutsConfig,
    pub window_position: Option<WindowPos>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            language: "es".to_string(),
            character_id: "momonga".to_string(),
            scale: 1.0,
            opacity: 1.0,
            mirror: false,
            always_on_top: true,
            click_through: false,
            autostart: false,
            paw_mode: "mouse-and-keyboard".to_string(),
            palette: "momonga-classic".to_string(),
            props: PropsConfig::default(),
            sound: SoundConfig::default(),
            shortcuts: ShortcutsConfig::default(),
            window_position: None,
        }
    }
}

impl AppConfig {
    pub fn sanitized(mut self) -> Self {
        self.scale = if self.scale.is_finite() {
            self.scale.clamp(0.5, 1.8)
        } else {
            1.0
        };
        self.opacity = if self.opacity.is_finite() {
            self.opacity.clamp(0.2, 1.0)
        } else {
            1.0
        };
        self.sound.volume = if self.sound.volume.is_finite() {
            self.sound.volume.clamp(0.0, 1.0)
        } else {
            0.45
        };
        if self.language != "es" && self.language != "en" {
            self.language = "es".to_string();
        }
        if self.character_id.trim().is_empty() {
            self.character_id = "momonga".to_string();
        }
        if self.paw_mode != "mouse-and-keyboard" && self.paw_mode != "two-paws-keyboard" {
            self.paw_mode = "mouse-and-keyboard".to_string();
        }
        match self.palette.as_str() {
            "momonga-classic" | "sakura-milk" | "sky-soda" | "midnight-lavender" => {}
            _ => self.palette = "momonga-classic".to_string(),
        }
        self
    }
}

pub struct AppState {
    pub config: Mutex<AppConfig>,
    pub shortcut_map: Mutex<HashMap<u32, ShortcutAction>>,
    pub visible: Mutex<bool>,
}

impl AppState {
    pub fn new(config: AppConfig) -> Self {
        Self {
            config: Mutex::new(config),
            shortcut_map: Mutex::new(HashMap::new()),
            visible: Mutex::new(true),
        }
    }
}

fn config_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("Cannot resolve app config dir: {e}"))?;
    Ok(dir.join("config.json"))
}

pub fn load_config(app: &AppHandle) -> AppConfig {
    let Ok(path) = config_file_path(app) else {
        return AppConfig::default();
    };
    let Ok(raw) = fs::read_to_string(&path) else {
        return AppConfig::default();
    };
    serde_json::from_str::<AppConfig>(&raw)
        .map(AppConfig::sanitized)
        .unwrap_or_default()
}

pub fn save_config(app: &AppHandle, cfg: &AppConfig) -> Result<(), String> {
    let path = config_file_path(app)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed creating config dir: {e}"))?;
    }
    let json = serde_json::to_string_pretty(cfg)
        .map_err(|e| format!("Failed serializing config: {e}"))?;
    fs::write(&path, json).map_err(|e| format!("Failed writing config file: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_matches_spec() {
        let cfg = AppConfig::default();
        assert_eq!(cfg.language, "es");
        assert_eq!(cfg.character_id, "momonga");
        assert_eq!(cfg.paw_mode, "mouse-and-keyboard");
        assert_eq!(cfg.palette, "momonga-classic");
        assert!(!cfg.sound.enabled);
        assert!(!cfg.props.rice_bowl);
        assert!(!cfg.props.yellow_cushion);
        assert!(!cfg.props.sakura_petals);
        assert!(cfg.always_on_top);
        assert!(!cfg.click_through);
    }

    #[test]
    fn sanitized_clamps_ranges_and_fallbacks() {
        let mut cfg = AppConfig::default();
        cfg.scale = 5.0;
        cfg.opacity = 0.01;
        cfg.sound.volume = -2.0;
        cfg.language = "fr".to_string();
        cfg.paw_mode = "invalid".to_string();
        cfg.palette = "unknown".to_string();

        let clean = cfg.sanitized();
        assert!((clean.scale - 1.8).abs() < 1e-9);
        assert!((clean.opacity - 0.2).abs() < 1e-9);
        assert!((clean.sound.volume - 0.0).abs() < 1e-9);
        assert_eq!(clean.language, "es");
        assert_eq!(clean.paw_mode, "mouse-and-keyboard");
        assert_eq!(clean.palette, "momonga-classic");
    }

    #[test]
    fn partial_json_deserializes_with_defaults() {
        let raw = r#"{"language":"en","mirror":true,"props":{"riceBowl":true}}"#;
        let parsed: AppConfig = serde_json::from_str(raw).unwrap();
        let clean = parsed.sanitized();
        assert_eq!(clean.language, "en");
        assert!(clean.mirror);
        assert!(clean.props.rice_bowl);
        assert!(!clean.props.sakura_petals);
        assert_eq!(clean.palette, "momonga-classic");
    }
}
