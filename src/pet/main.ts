import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { createCharacterRenderer } from '../characters/registry';
import type { CharacterRenderer } from '../characters/types';
import { SoundEngine } from '../shared/soundEngine';
import {
  DEFAULT_CONFIG,
  type AppConfig,
  type EmoteId,
  type InputEventPayload,
} from '../shared/types';

const canvas = document.getElementById('pet-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

let config: AppConfig = structuredClone(DEFAULT_CONFIG);
let character: CharacterRenderer = createCharacterRenderer(config.characterId);
const sound = new SoundEngine();

function applyVisualConfig(next: AppConfig): void {
  const prevChar = config.characterId;
  config = next;
  if (next.characterId !== prevChar) {
    character = createCharacterRenderer(next.characterId);
  }
  canvas.style.opacity = String(next.opacity);
  sound.configure(next.sound.enabled, next.sound.volume);
}

function keyPitchSeed(keyId: string): number {
  let hash = 0;
  for (let i = 0; i < keyId.length; i++) {
    hash = (hash * 31 + keyId.charCodeAt(i)) & 0xff;
  }
  return hash / 255;
}

function resizeCanvasIfNeeded(): void {
  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.max(1, Math.round(window.innerWidth * dpr));
  const targetH = Math.max(1, Math.round(window.innerHeight * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
}

let lastTime = performance.now();
function renderFrame(now: number): void {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  resizeCanvasIfNeeded();
  character.update(dt, config);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scaleX = canvas.width / character.baseWidth;
  const scaleY = canvas.height / character.baseHeight;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  character.render(ctx, config);

  requestAnimationFrame(renderFrame);
}

async function bootstrap(): Promise<void> {
  try {
    const loaded = await invoke<AppConfig>('get_config');
    applyVisualConfig(loaded);
  } catch (err) {
    console.warn('[deskawa] Failed to load initial config:', err);
  }

  const win = getCurrentWindow();

  // Dragging & right-click context menu (active whenever click-through is off)
  canvas.addEventListener('pointerdown', (e) => {
    if (config.clickThrough) return;
    if (e.button === 0) {
      void win.startDragging();
    }
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (config.clickThrough) return;
    void invoke('open_settings_window');
  });

  // Persist dragged window position with debounce
  let moveTimer: number | undefined;
  await win.onMoved(({ payload }) => {
    window.clearTimeout(moveTimer);
    moveTimer = window.setTimeout(() => {
      void invoke('save_window_position', { x: payload.x, y: payload.y });
    }, 400);
  });

  // Global input events from Win32 hook
  await listen<InputEventPayload>('input-event', ({ payload }) => {
    character.onInput(payload, config);
    if (payload.type === 'keyDown') {
      sound.playKeyClick(keyPitchSeed(payload.keyId));
    } else if (payload.type === 'mouseDown') {
      sound.playMouseClick(payload.button === 'right');
    } else if (payload.type === 'mouseWheel') {
      sound.playScrollTick();
    }
  });

  // Live config updates from settings or tray
  await listen<AppConfig>('config-updated', ({ payload }) => {
    applyVisualConfig(payload);
  });

  // Emote triggers from tray, global shortcuts, or settings
  await listen<EmoteId>('trigger-emote', ({ payload }) => {
    character.triggerEmote(payload);
  });

  requestAnimationFrame(renderFrame);
}

void bootstrap();
