use serde::Serialize;
use std::collections::HashSet;
use std::sync::mpsc::{self, Sender};
use std::sync::OnceLock;
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum InputEventPayload {
    KeyDown {
        #[serde(rename = "keyId")]
        key_id: String,
    },
    KeyUp {
        #[serde(rename = "keyId")]
        key_id: String,
    },
    MouseMove {
        x: f64,
        y: f64,
    },
    MouseDown {
        button: &'static str,
    },
    MouseUp {
        button: &'static str,
    },
    MouseWheel {
        delta: i32,
    },
}

#[derive(Debug, Clone, Copy)]
enum RawInputEvent {
    Key {
        scan_code: u32,
        extended: bool,
        pressed: bool,
    },
    MouseMove {
        x: i32,
        y: i32,
    },
    MouseButton {
        button: &'static str,
        pressed: bool,
    },
    MouseWheel {
        delta: i32,
    },
}

static HOOK_SENDER: OnceLock<Sender<RawInputEvent>> = OnceLock::new();

/// Maps PS/2 Set 1 hardware scan code + extended bit to physical key IDs.
/// Using physical scan codes keeps Spanish/English layouts (including Ñ, dead keys,
/// accents) working without calling ToUnicodeEx inside the low-level hook.
pub fn map_scancode_to_key_id(scan_code: u32, extended: bool) -> Option<&'static str> {
    if extended {
        return match scan_code {
            0x1C => Some("Enter"),        // Numpad Enter
            0x1D => Some("ControlRight"), // Right Ctrl
            0x35 => Some("Slash"),        // Numpad /
            0x38 => Some("AltRight"),     // Right Alt / AltGr
            0x48 => Some("ArrowUp"),
            0x4B => Some("ArrowLeft"),
            0x4D => Some("ArrowRight"),
            0x50 => Some("ArrowDown"),
            0x53 => Some("Backspace"),    // Delete -> mapped to top-right cluster
            0x5B | 0x5C => Some("MetaLeft"),
            _ => None,
        };
    }

    match scan_code {
        0x01 => Some("Backquote"), // Escape -> top-left corner key
        0x02 => Some("Digit1"),
        0x03 => Some("Digit2"),
        0x04 => Some("Digit3"),
        0x05 => Some("Digit4"),
        0x06 => Some("Digit5"),
        0x07 => Some("Digit6"),
        0x08 => Some("Digit7"),
        0x09 => Some("Digit8"),
        0x0A => Some("Digit9"),
        0x0B => Some("Digit0"),
        0x0C => Some("Minus"),
        0x0D => Some("Equal"),
        0x0E => Some("Backspace"),
        0x0F => Some("Tab"),
        0x10 => Some("KeyQ"),
        0x11 => Some("KeyW"),
        0x12 => Some("KeyE"),
        0x13 => Some("KeyR"),
        0x14 => Some("KeyT"),
        0x15 => Some("KeyY"),
        0x16 => Some("KeyU"),
        0x17 => Some("KeyI"),
        0x18 => Some("KeyO"),
        0x19 => Some("KeyP"),
        0x1A => Some("BracketLeft"),
        0x1B => Some("BracketRight"),
        0x1C => Some("Enter"),
        0x1D => Some("ControlLeft"),
        0x1E => Some("KeyA"),
        0x1F => Some("KeyS"),
        0x20 => Some("KeyD"),
        0x21 => Some("KeyF"),
        0x22 => Some("KeyG"),
        0x23 => Some("KeyH"),
        0x24 => Some("KeyJ"),
        0x25 => Some("KeyK"),
        0x26 => Some("KeyL"),
        0x27 => Some("Semicolon"), // Ñ on Spanish ISO/ANSI layouts
        0x28 => Some("Quote"),
        0x29 => Some("Backquote"),
        0x2A => Some("ShiftLeft"),
        0x2B => Some("Backslash"),
        0x2C => Some("KeyZ"),
        0x2D => Some("KeyX"),
        0x2E => Some("KeyC"),
        0x2F => Some("KeyV"),
        0x30 => Some("KeyB"),
        0x31 => Some("KeyN"),
        0x32 => Some("KeyM"),
        0x33 => Some("Comma"),
        0x34 => Some("Period"),
        0x35 => Some("Slash"),
        0x36 => Some("ShiftRight"),
        0x38 => Some("AltLeft"),
        0x39 => Some("Space"),
        0x3A => Some("CapsLock"),
        0x56 => Some("ShiftLeft"), // ISO '< >' key next to Left Shift
        // Function keys map nicely across the top row for visual feedback
        0x3B..=0x44 => {
            let idx = scan_code - 0x3B;
            Some(match idx {
                0 => "Digit1",
                1 => "Digit2",
                2 => "Digit3",
                3 => "Digit4",
                4 => "Digit5",
                5 => "Digit6",
                6 => "Digit7",
                7 => "Digit8",
                8 => "Digit9",
                _ => "Digit0",
            })
        }
        0x57 => Some("Minus"), // F11
        0x58 => Some("Equal"), // F12
        _ => None,
    }
}

pub fn normalize_point_in_rect(
    x: i32,
    y: i32,
    left: i32,
    top: i32,
    right: i32,
    bottom: i32,
) -> (f64, f64) {
    let width = (right - left).max(1) as f64;
    let height = (bottom - top).max(1) as f64;
    let nx = ((x - left) as f64 / width).clamp(0.0, 1.0);
    let ny = ((y - top) as f64 / height).clamp(0.0, 1.0);
    (nx, ny)
}

#[cfg(windows)]
fn normalize_cursor_position(x: i32, y: i32) -> (f64, f64) {
    use windows_sys::Win32::Foundation::POINT;
    use windows_sys::Win32::Graphics::Gdi::{
        GetMonitorInfoW, MonitorFromPoint, MONITORINFO, MONITOR_DEFAULTTONEAREST,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        GetSystemMetrics, SM_CXVIRTUALSCREEN, SM_CYVIRTUALSCREEN, SM_XVIRTUALSCREEN,
        SM_YVIRTUALSCREEN,
    };

    unsafe {
        let pt = POINT { x, y };
        let hmon = MonitorFromPoint(pt, MONITOR_DEFAULTTONEAREST);
        if !hmon.is_null() {
            let mut info: MONITORINFO = std::mem::zeroed();
            info.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
            if GetMonitorInfoW(hmon, &mut info) != 0 {
                return normalize_point_in_rect(
                    x,
                    y,
                    info.rcMonitor.left,
                    info.rcMonitor.top,
                    info.rcMonitor.right,
                    info.rcMonitor.bottom,
                );
            }
        }

        let vx = GetSystemMetrics(SM_XVIRTUALSCREEN);
        let vy = GetSystemMetrics(SM_YVIRTUALSCREEN);
        let vw = GetSystemMetrics(SM_CXVIRTUALSCREEN).max(1);
        let vh = GetSystemMetrics(SM_CYVIRTUALSCREEN).max(1);
        normalize_point_in_rect(x, y, vx, vy, vx + vw, vy + vh)
    }
}

#[cfg(not(windows))]
fn normalize_cursor_position(_x: i32, _y: i32) -> (f64, f64) {
    (0.5, 0.5)
}

pub fn start_input_hook(app: AppHandle) {
    let (tx, rx) = mpsc::channel::<RawInputEvent>();
    if HOOK_SENDER.set(tx).is_err() {
        return;
    }

    // Emitter thread: throttles MouseMove to ~60Hz while forwarding key/click events immediately.
    thread::Builder::new()
        .name("deskawa-input-emitter".to_string())
        .spawn(move || {
            let mut pressed_keys: HashSet<&'static str> = HashSet::new();
            let mut pending_move: Option<(i32, i32)> = None;
            let mut last_move_emit = Instant::now() - Duration::from_millis(20);
            let move_interval = Duration::from_millis(16);

            loop {
                let timeout = if pending_move.is_some() {
                    Duration::from_millis(8)
                } else {
                    Duration::from_millis(100)
                };

                match rx.recv_timeout(timeout) {
                    Ok(ev) => {
                        dispatch_raw_event(&app, ev, &mut pressed_keys, &mut pending_move);
                        while let Ok(next_ev) = rx.try_recv() {
                            dispatch_raw_event(
                                &app,
                                next_ev,
                                &mut pressed_keys,
                                &mut pending_move,
                            );
                        }
                    }
                    Err(mpsc::RecvTimeoutError::Timeout) => {}
                    Err(mpsc::RecvTimeoutError::Disconnected) => break,
                }

                if let Some((mx, my)) = pending_move {
                    if last_move_emit.elapsed() >= move_interval {
                        let (nx, ny) = normalize_cursor_position(mx, my);
                        let _ = app.emit_to(
                            "pet",
                            "input-event",
                            InputEventPayload::MouseMove { x: nx, y: ny },
                        );
                        pending_move = None;
                        last_move_emit = Instant::now();
                    }
                }
            }
        })
        .ok();

    #[cfg(windows)]
    start_windows_ll_hooks();
}

fn dispatch_raw_event(
    app: &AppHandle,
    ev: RawInputEvent,
    pressed_keys: &mut HashSet<&'static str>,
    pending_move: &mut Option<(i32, i32)>,
) {
    match ev {
        RawInputEvent::Key {
            scan_code,
            extended,
            pressed,
        } => {
            if let Some(key_id) = map_scancode_to_key_id(scan_code, extended) {
                if pressed {
                    if pressed_keys.insert(key_id) {
                        let _ = app.emit_to(
                            "pet",
                            "input-event",
                            InputEventPayload::KeyDown {
                                key_id: key_id.to_string(),
                            },
                        );
                    }
                } else {
                    pressed_keys.remove(key_id);
                    let _ = app.emit_to(
                        "pet",
                        "input-event",
                        InputEventPayload::KeyUp {
                            key_id: key_id.to_string(),
                        },
                    );
                }
            }
        }
        RawInputEvent::MouseMove { x, y } => {
            *pending_move = Some((x, y));
        }
        RawInputEvent::MouseButton { button, pressed } => {
            let payload = if pressed {
                InputEventPayload::MouseDown { button }
            } else {
                InputEventPayload::MouseUp { button }
            };
            let _ = app.emit_to("pet", "input-event", payload);
        }
        RawInputEvent::MouseWheel { delta } => {
            let _ = app.emit_to("pet", "input-event", InputEventPayload::MouseWheel { delta });
        }
    }
}

#[cfg(windows)]
fn start_windows_ll_hooks() {
    use windows_sys::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CallNextHookEx, DispatchMessageW, GetMessageW, SetWindowsHookExW, TranslateMessage,
        UnhookWindowsHookEx, KBDLLHOOKSTRUCT, LLKHF_EXTENDED, MSG, MSLLHOOKSTRUCT,
        WH_KEYBOARD_LL, WH_MOUSE_LL, WM_KEYDOWN, WM_KEYUP, WM_LBUTTONDOWN, WM_LBUTTONUP,
        WM_MBUTTONDOWN, WM_MBUTTONUP, WM_MOUSEMOVE, WM_MOUSEWHEEL, WM_RBUTTONDOWN, WM_RBUTTONUP,
        WM_SYSKEYDOWN, WM_SYSKEYUP,
    };

    unsafe extern "system" fn keyboard_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
        if code >= 0 && lparam != 0 {
            let kb = &*(lparam as *const KBDLLHOOKSTRUCT);
            let msg = wparam as u32;
            let pressed = msg == WM_KEYDOWN || msg == WM_SYSKEYDOWN;
            let released = msg == WM_KEYUP || msg == WM_SYSKEYUP;
            if pressed || released {
                let extended = (kb.flags & LLKHF_EXTENDED) != 0;
                if let Some(tx) = HOOK_SENDER.get() {
                    let _ = tx.send(RawInputEvent::Key {
                        scan_code: kb.scanCode,
                        extended,
                        pressed,
                    });
                }
            }
        }
        CallNextHookEx(std::ptr::null_mut(), code, wparam, lparam)
    }

    unsafe extern "system" fn mouse_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
        if code >= 0 && lparam != 0 {
            let ms = &*(lparam as *const MSLLHOOKSTRUCT);
            let msg = wparam as u32;
            let ev = match msg {
                WM_MOUSEMOVE => Some(RawInputEvent::MouseMove {
                    x: ms.pt.x,
                    y: ms.pt.y,
                }),
                WM_LBUTTONDOWN => Some(RawInputEvent::MouseButton {
                    button: "left",
                    pressed: true,
                }),
                WM_LBUTTONUP => Some(RawInputEvent::MouseButton {
                    button: "left",
                    pressed: false,
                }),
                WM_RBUTTONDOWN => Some(RawInputEvent::MouseButton {
                    button: "right",
                    pressed: true,
                }),
                WM_RBUTTONUP => Some(RawInputEvent::MouseButton {
                    button: "right",
                    pressed: false,
                }),
                WM_MBUTTONDOWN => Some(RawInputEvent::MouseButton {
                    button: "middle",
                    pressed: true,
                }),
                WM_MBUTTONUP => Some(RawInputEvent::MouseButton {
                    button: "middle",
                    pressed: false,
                }),
                WM_MOUSEWHEEL => {
                    let delta = ((ms.mouseData >> 16) as i16) as i32;
                    Some(RawInputEvent::MouseWheel { delta })
                }
                _ => None,
            };
            if let (Some(event), Some(tx)) = (ev, HOOK_SENDER.get()) {
                let _ = tx.send(event);
            }
        }
        CallNextHookEx(std::ptr::null_mut(), code, wparam, lparam)
    }

    thread::Builder::new()
        .name("deskawa-win32-hook".to_string())
        .spawn(move || unsafe {
            let kb_hook = SetWindowsHookExW(WH_KEYBOARD_LL, Some(keyboard_proc), std::ptr::null_mut(), 0);
            let mouse_hook = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse_proc), std::ptr::null_mut(), 0);

            if kb_hook.is_null() || mouse_hook.is_null() {
                eprintln!("[deskawa] Warning: failed to install one or more Win32 input hooks");
            }

            let mut msg: MSG = std::mem::zeroed();
            while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }

            if !kb_hook.is_null() {
                UnhookWindowsHookEx(kb_hook);
            }
            if !mouse_hook.is_null() {
                UnhookWindowsHookEx(mouse_hook);
            }
        })
        .ok();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_standard_and_spanish_physical_keys() {
        assert_eq!(map_scancode_to_key_id(0x10, false), Some("KeyQ"));
        assert_eq!(map_scancode_to_key_id(0x1E, false), Some("KeyA"));
        assert_eq!(map_scancode_to_key_id(0x27, false), Some("Semicolon")); // Ñ on ES
        assert_eq!(map_scancode_to_key_id(0x56, false), Some("ShiftLeft")); // ISO < >
        assert_eq!(map_scancode_to_key_id(0x39, false), Some("Space"));
        assert_eq!(map_scancode_to_key_id(0x1C, false), Some("Enter"));
    }

    #[test]
    fn distinguishes_extended_arrow_keys_from_numpad() {
        assert_eq!(map_scancode_to_key_id(0x48, true), Some("ArrowUp"));
        assert_eq!(map_scancode_to_key_id(0x50, true), Some("ArrowDown"));
        assert_eq!(map_scancode_to_key_id(0x4B, true), Some("ArrowLeft"));
        assert_eq!(map_scancode_to_key_id(0x4D, true), Some("ArrowRight"));
        // Numpad 8/2/4/6 without extended flag do not misfire as arrows
        assert_eq!(map_scancode_to_key_id(0x48, false), None);
        assert_eq!(map_scancode_to_key_id(0x38, true), Some("AltRight"));
        assert_eq!(map_scancode_to_key_id(0x38, false), Some("AltLeft"));
    }

    #[test]
    fn normalizes_coordinates_with_clamping() {
        let (x0, y0) = normalize_point_in_rect(1920, 540, 1920, 0, 3840, 1080);
        assert!((x0 - 0.0).abs() < 1e-9);
        assert!((y0 - 0.5).abs() < 1e-9);

        let (x1, y1) = normalize_point_in_rect(5000, -50, 0, 0, 1920, 1080);
        assert!((x1 - 1.0).abs() < 1e-9);
        assert!((y1 - 0.0).abs() < 1e-9);
    }
}
