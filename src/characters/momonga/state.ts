import { computeKeyboardGeometry, type KeyboardBounds, type KeyQuad } from '../../shared/keyboardLayout';
import type { AppConfig, EmoteId, InputEventPayload } from '../../shared/types';

export const DESK_KEYBOARD_BOUNDS: KeyboardBounds = {
  topY: 244,
  bottomY: 316,
  topLeftX: 148,
  topRightX: 332,
  bottomLeftX: 128,
  bottomRightX: 352,
};

export interface SakuraPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  alpha: number;
}

export interface MomongaState {
  time: number;
  // Raw normalized cursor 0..1
  cursorNormX: number;
  cursorNormY: number;
  // Smoothed cursor 0..1
  smoothCursorX: number;
  smoothCursorY: number;
  // Look vector (-1..1)
  lookX: number;
  lookY: number;
  // Mouse clicks & wheel
  mouseLeftDown: boolean;
  mouseRightDown: boolean;
  mouseMiddleDown: boolean;
  mouseClickDip: number;
  wheelPulse: number;
  // Active keys (map keyId -> press time / held)
  heldKeys: Set<string>;
  keyFlash: Map<string, number>;
  // Paws
  rightPawTargetX: number;
  rightPawTargetY: number;
  rightPawX: number;
  rightPawY: number;
  rightPawDown: number;
  rightPawHoldTimer: number;

  leftPawTargetX: number;
  leftPawTargetY: number;
  leftPawX: number;
  leftPawY: number;
  leftPawOnKeyboard: number;
  leftPawHoldTimer: number;

  // Tail & bounce
  tailLift: number;
  tailTargetLift: number;
  tailSwayPhase: number;
  headBounce: number;
  headBounceVel: number;

  // Blinking & expressions
  blinkTimer: number;
  blinkAmount: number;
  typingTimestamps: number[];
  lastActivityTime: number;
  manualEmote: EmoteId;
  manualEmoteRemaining: number;
  activeExpression: 'smug' | 'excited' | 'sleepy' | 'happy' | 'crybaby';

  // Keyboard geometry cache
  keyboard: {
    keys: KeyQuad[];
    byId: Map<string, KeyQuad>;
  };

  // Sakura petals
  petals: SakuraPetal[];
}

export const IDLE_RIGHT_PAW = { x: 292, y: 228 };
export const MOUSEPAD_CENTER = { x: 96, y: 280 };

function makePetal(randomY = false): SakuraPetal {
  return {
    x: 20 + Math.random() * 380,
    y: randomY ? 20 + Math.random() * 240 : -12 - Math.random() * 40,
    vx: -8 + Math.random() * 16,
    vy: 18 + Math.random() * 22,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 2.4,
    size: 4.5 + Math.random() * 3.5,
    alpha: 0.65 + Math.random() * 0.3,
  };
}

export function createMomongaState(): MomongaState {
  const keyboard = computeKeyboardGeometry(DESK_KEYBOARD_BOUNDS);
  const petals: SakuraPetal[] = [];
  for (let i = 0; i < 11; i++) {
    petals.push(makePetal(true));
  }

  return {
    time: 0,
    cursorNormX: 0.5,
    cursorNormY: 0.5,
    smoothCursorX: 0.5,
    smoothCursorY: 0.5,
    lookX: 0,
    lookY: 0,
    mouseLeftDown: false,
    mouseRightDown: false,
    mouseMiddleDown: false,
    mouseClickDip: 0,
    wheelPulse: 0,
    heldKeys: new Set(),
    keyFlash: new Map(),
    rightPawTargetX: IDLE_RIGHT_PAW.x,
    rightPawTargetY: IDLE_RIGHT_PAW.y,
    rightPawX: IDLE_RIGHT_PAW.x,
    rightPawY: IDLE_RIGHT_PAW.y,
    rightPawDown: 0,
    rightPawHoldTimer: 0,
    leftPawTargetX: MOUSEPAD_CENTER.x,
    leftPawTargetY: MOUSEPAD_CENTER.y,
    leftPawX: MOUSEPAD_CENTER.x,
    leftPawY: MOUSEPAD_CENTER.y,
    leftPawOnKeyboard: 0,
    leftPawHoldTimer: 0,
    tailLift: 0,
    tailTargetLift: 0,
    tailSwayPhase: 0,
    headBounce: 0,
    headBounceVel: 0,
    blinkTimer: 2.8,
    blinkAmount: 0,
    typingTimestamps: [],
    lastActivityTime: 0,
    manualEmote: 'auto',
    manualEmoteRemaining: 0,
    activeExpression: 'smug',
    keyboard,
    petals,
  };
}

function mouseTargetForCursor(nx: number, ny: number): { x: number; y: number } {
  // Subtle movement on the lavender mousepad
  return {
    x: MOUSEPAD_CENTER.x + (nx - 0.5) * 24,
    y: MOUSEPAD_CENTER.y + (ny - 0.5) * 14,
  };
}

export function handleMomongaInput(
  state: MomongaState,
  event: InputEventPayload,
  config: AppConfig,
): void {
  state.lastActivityTime = state.time;

  switch (event.type) {
    case 'mouseMove': {
      state.cursorNormX = event.x;
      state.cursorNormY = event.y;
      // If user moves the mouse, bring left paw back to mouse promptly
      if (state.leftPawOnKeyboard > 0) {
        state.leftPawHoldTimer = 0;
      }
      break;
    }
    case 'mouseDown': {
      if (event.button === 'left') state.mouseLeftDown = true;
      if (event.button === 'right') state.mouseRightDown = true;
      if (event.button === 'middle') state.mouseMiddleDown = true;
      state.mouseClickDip = 1;
      state.leftPawHoldTimer = 0;
      break;
    }
    case 'mouseUp': {
      if (event.button === 'left') state.mouseLeftDown = false;
      if (event.button === 'right') state.mouseRightDown = false;
      if (event.button === 'middle') state.mouseMiddleDown = false;
      break;
    }
    case 'mouseWheel': {
      state.wheelPulse = event.delta >= 0 ? 1 : -1;
      state.leftPawHoldTimer = 0;
      break;
    }
    case 'keyDown': {
      state.heldKeys.add(event.keyId);
      state.keyFlash.set(event.keyId, 1.0);
      state.typingTimestamps.push(state.time);
      state.headBounceVel += 26;
      state.tailTargetLift = 1.0;

      const quad = state.keyboard.byId.get(event.keyId);
      if (quad) {
        const useLeftPaw =
          config.pawMode === 'two-paws-keyboard' && quad.side === 'left';
        if (useLeftPaw) {
          state.leftPawTargetX = quad.cx;
          state.leftPawTargetY = quad.cy - 2;
          state.leftPawHoldTimer = 0.16;
        } else {
          state.rightPawTargetX = quad.cx;
          state.rightPawTargetY = quad.cy - 2;
          state.rightPawHoldTimer = 0.17;
        }
      } else {
        // Fallback tap near center of keyboard
        state.rightPawTargetX = 238;
        state.rightPawTargetY = 285;
        state.rightPawHoldTimer = 0.15;
      }
      break;
    }
    case 'keyUp': {
      state.heldKeys.delete(event.keyId);
      break;
    }
  }
}

export function triggerMomongaEmote(state: MomongaState, emote: EmoteId): void {
  if (emote === 'auto') {
    state.manualEmote = 'auto';
    state.manualEmoteRemaining = 0;
  } else {
    state.manualEmote = emote;
    state.manualEmoteRemaining = 6.0;
  }
}

function expLerp(current: number, target: number, speed: number, dt: number): number {
  const factor = 1 - Math.exp(-speed * dt);
  return current + (target - current) * factor;
}

export function updateMomongaState(
  state: MomongaState,
  dt: number,
  config: AppConfig,
): void {
  state.time += dt;

  // Smooth cursor & eye look direction
  state.smoothCursorX = expLerp(state.smoothCursorX, state.cursorNormX, 18, dt);
  state.smoothCursorY = expLerp(state.smoothCursorY, state.cursorNormY, 18, dt);

  const rawLookX = (state.smoothCursorX - 0.5) * 2 * (config.mirror ? -1 : 1);
  const rawLookY = (state.smoothCursorY - 0.5) * 2;
  state.lookX = expLerp(state.lookX, rawLookX, 14, dt);
  state.lookY = expLerp(state.lookY, rawLookY, 14, dt);

  // Decay key flashes
  for (const [k, v] of state.keyFlash.entries()) {
    if (state.heldKeys.has(k)) {
      state.keyFlash.set(k, 1.0);
    } else {
      const next = v - dt * 6.5;
      if (next <= 0) {
        state.keyFlash.delete(k);
      } else {
        state.keyFlash.set(k, next);
      }
    }
  }

  // Right paw spring
  if (state.heldKeys.size > 0) {
    state.rightPawHoldTimer = Math.max(state.rightPawHoldTimer, 0.08);
  } else {
    state.rightPawHoldTimer = Math.max(0, state.rightPawHoldTimer - dt);
  }

  const rightActive = state.rightPawHoldTimer > 0;
  const rxTarget = rightActive ? state.rightPawTargetX : IDLE_RIGHT_PAW.x;
  const ryTarget = rightActive ? state.rightPawTargetY : IDLE_RIGHT_PAW.y;
  state.rightPawX = expLerp(state.rightPawX, rxTarget, rightActive ? 28 : 13, dt);
  state.rightPawY = expLerp(state.rightPawY, ryTarget, rightActive ? 28 : 13, dt);
  state.rightPawDown = expLerp(state.rightPawDown, rightActive ? 1 : 0, rightActive ? 26 : 12, dt);

  // Left paw (mouse or left keyboard half in two-paws-keyboard mode)
  state.leftPawHoldTimer = Math.max(0, state.leftPawHoldTimer - dt);
  const leftUsingKeyboard =
    config.pawMode === 'two-paws-keyboard' && state.leftPawHoldTimer > 0;
  const mouseTarget = mouseTargetForCursor(state.smoothCursorX, state.smoothCursorY);
  const lxTarget = leftUsingKeyboard ? state.leftPawTargetX : mouseTarget.x;
  const lyTarget = leftUsingKeyboard ? state.leftPawTargetY : mouseTarget.y;
  state.leftPawX = expLerp(state.leftPawX, lxTarget, 22, dt);
  state.leftPawY = expLerp(state.leftPawY, lyTarget, 22, dt);
  state.leftPawOnKeyboard = expLerp(state.leftPawOnKeyboard, leftUsingKeyboard ? 1 : 0, 18, dt);

  // Mouse click dip & wheel decay
  const anyMouseBtn = state.mouseLeftDown || state.mouseRightDown || state.mouseMiddleDown;
  state.mouseClickDip = expLerp(state.mouseClickDip, anyMouseBtn ? 1 : 0, anyMouseBtn ? 30 : 16, dt);
  state.wheelPulse = expLerp(state.wheelPulse, 0, 14, dt);

  // Typing rate & tail lift
  const cutoff = state.time - 1.2;
  while (state.typingTimestamps.length > 0 && state.typingTimestamps[0] < cutoff) {
    state.typingTimestamps.shift();
  }
  const typingSpeed = state.typingTimestamps.length / 1.2;
  const tailGoal = state.heldKeys.size > 0 || typingSpeed > 0.4 ? 1 : 0;
  state.tailLift = expLerp(state.tailLift, tailGoal, tailGoal > 0 ? 11 : 3.5, dt);
  state.tailSwayPhase += dt * (2.0 + Math.min(typingSpeed, 10) * 0.85);

  // Head bounce spring-damper
  const springK = 180;
  const damping = 18;
  const accel = -springK * state.headBounce - damping * state.headBounceVel;
  state.headBounceVel += accel * dt;
  state.headBounce += state.headBounceVel * dt;

  // Natural blink
  state.blinkTimer -= dt;
  const blinkWindow = 0.14;
  if (state.blinkTimer <= 0) {
    state.blinkTimer = 2.8 + Math.random() * 3.2;
    state.blinkAmount = 0;
  } else if (state.blinkTimer < blinkWindow) {
    const p = 1 - state.blinkTimer / blinkWindow;
    state.blinkAmount = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
  } else {
    state.blinkAmount = 0;
  }

  // Expression state machine
  if (state.manualEmote !== 'auto') {
    state.manualEmoteRemaining -= dt;
    if (state.manualEmoteRemaining <= 0) {
      state.manualEmote = 'auto';
      state.manualEmoteRemaining = 0;
    } else {
      state.activeExpression = state.manualEmote;
    }
  }

  if (state.manualEmote === 'auto') {
    const idleSecs = state.time - state.lastActivityTime;
    if (idleSecs > 120) {
      state.activeExpression = 'sleepy';
    } else if (typingSpeed >= 4.5) {
      state.activeExpression = 'excited';
    } else {
      state.activeExpression = 'smug';
    }
  }

  // Update sakura petals if enabled
  if (config.props.sakuraPetals) {
    for (const petal of state.petals) {
      petal.x += (petal.vx + Math.sin(state.time * 1.6 + petal.rot) * 9) * dt;
      petal.y += petal.vy * dt;
      petal.rot += petal.vrot * dt;
      if (petal.y > 315) {
        const fresh = makePetal(false);
        petal.x = fresh.x;
        petal.y = fresh.y;
        petal.vx = fresh.vx;
        petal.vy = fresh.vy;
        petal.rot = fresh.rot;
      }
    }
  }
}
