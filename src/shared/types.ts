export type Language = 'es' | 'en';
export type PawMode = 'mouse-and-keyboard' | 'two-paws-keyboard';
export type PaletteId =
  | 'momonga-classic'
  | 'sakura-milk'
  | 'sky-soda'
  | 'midnight-lavender';
export type EmoteId = 'auto' | 'smug' | 'happy' | 'crybaby';

export interface PropsConfig {
  riceBowl: boolean;
  yellowCushion: boolean;
  sakuraPetals: boolean;
}

export interface SoundConfig {
  enabled: boolean;
  volume: number;
}

export interface ShortcutsConfig {
  toggleVisible: string;
  toggleClickThrough: string;
  emoteSmug: string;
  emoteHappy: string;
  emoteCrybaby: string;
}

export interface WindowPos {
  x: number;
  y: number;
}

export interface AppConfig {
  language: Language;
  characterId: string;
  scale: number;
  opacity: number;
  mirror: boolean;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  autostart: boolean;
  pawMode: PawMode;
  palette: PaletteId;
  props: PropsConfig;
  sound: SoundConfig;
  shortcuts: ShortcutsConfig;
  windowPosition: WindowPos | null;
}

export interface UpdateConfigResult {
  config: AppConfig;
  shortcutWarnings: string[];
}

export type InputEventPayload =
  | { type: 'keyDown'; keyId: string }
  | { type: 'keyUp'; keyId: string }
  | { type: 'mouseMove'; x: number; y: number }
  | { type: 'mouseDown'; button: 'left' | 'right' | 'middle' }
  | { type: 'mouseUp'; button: 'left' | 'right' | 'middle' }
  | { type: 'mouseWheel'; delta: number };

export const DEFAULT_CONFIG: AppConfig = {
  language: 'es',
  characterId: 'momonga',
  scale: 1.0,
  opacity: 1.0,
  mirror: false,
  alwaysOnTop: true,
  clickThrough: false,
  autostart: false,
  pawMode: 'mouse-and-keyboard',
  palette: 'momonga-classic',
  props: {
    riceBowl: false,
    yellowCushion: false,
    sakuraPetals: false,
  },
  sound: {
    enabled: false,
    volume: 0.45,
  },
  shortcuts: {
    toggleVisible: 'Ctrl+Shift+M',
    toggleClickThrough: 'Ctrl+Shift+P',
    emoteSmug: 'Ctrl+Alt+1',
    emoteHappy: 'Ctrl+Alt+2',
    emoteCrybaby: 'Ctrl+Alt+3',
  },
  windowPosition: null,
};
