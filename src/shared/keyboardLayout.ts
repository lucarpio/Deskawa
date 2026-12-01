export interface KeySpec {
  id: string;
  label: string;
  units: number;
  accent?: boolean;
}

export interface KeyQuad {
  id: string;
  label: string;
  row: number;
  accent: boolean;
  side: 'left' | 'right';
  // Clockwise quad corners in canvas space: top-left, top-right, bottom-right, bottom-left
  corners: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
  ];
  cx: number;
  cy: number;
  approxWidth: number;
  approxHeight: number;
}

export interface KeyboardBounds {
  topY: number;
  bottomY: number;
  topLeftX: number;
  topRightX: number;
  bottomLeftX: number;
  bottomRightX: number;
}

/**
 * Compact 65%-style keyboard oriented TOWARD Momonga (inverted from viewer's perspective),
 * matching the 3 reference screenshots:
 * - Row 0 (closest to viewer / bottom edge): Backspace on left -> digits 0..1 -> Backquote on right
 * - Row 4 (closest to Momonga / top edge): Arrows on left -> Space -> Alt/Win/Ctrl on right
 */
const KEY_ROWS: KeySpec[][] = [
  // Row 0 (15.0 units)
  [
    { id: 'Backspace', label: '←', units: 1.75 },
    { id: 'Equal', label: '=', units: 1 },
    { id: 'Minus', label: '-', units: 1 },
    { id: 'Digit0', label: '0', units: 1 },
    { id: 'Digit9', label: '9', units: 1 },
    { id: 'Digit8', label: '8', units: 1 },
    { id: 'Digit7', label: '7', units: 1 },
    { id: 'Digit6', label: '6', units: 1 },
    { id: 'Digit5', label: '5', units: 1 },
    { id: 'Digit4', label: '4', units: 1 },
    { id: 'Digit3', label: '3', units: 1 },
    { id: 'Digit2', label: '2', units: 1 },
    { id: 'Digit1', label: '1', units: 1 },
    { id: 'Backquote', label: '~', units: 1.25 },
  ],
  // Row 1 (15.0 units)
  [
    { id: 'Backslash', label: '\\', units: 1.25 },
    { id: 'BracketRight', label: ']', units: 1 },
    { id: 'BracketLeft', label: '[', units: 1 },
    { id: 'KeyP', label: 'P', units: 1 },
    { id: 'KeyO', label: 'O', units: 1 },
    { id: 'KeyI', label: 'I', units: 1 },
    { id: 'KeyU', label: 'U', units: 1 },
    { id: 'KeyY', label: 'Y', units: 1 },
    { id: 'KeyT', label: 'T', units: 1 },
    { id: 'KeyR', label: 'R', units: 1 },
    { id: 'KeyE', label: 'E', units: 1 },
    { id: 'KeyW', label: 'W', units: 1 },
    { id: 'KeyQ', label: 'Q', units: 1 },
    { id: 'Tab', label: 'Tab', units: 1.75 },
  ],
  // Row 2 (15.0 units)
  [
    { id: 'Enter', label: '↵', units: 2.0 },
    { id: 'Quote', label: "'", units: 1 },
    { id: 'Semicolon', label: ';', units: 1 },
    { id: 'KeyL', label: 'L', units: 1 },
    { id: 'KeyK', label: 'K', units: 1 },
    { id: 'KeyJ', label: 'J', units: 1 },
    { id: 'KeyH', label: 'H', units: 1 },
    { id: 'KeyG', label: 'G', units: 1 },
    { id: 'KeyF', label: 'F', units: 1 },
    { id: 'KeyD', label: 'D', units: 1 },
    { id: 'KeyS', label: 'S', units: 1 },
    { id: 'KeyA', label: 'A', units: 1 },
    { id: 'CapsLock', label: 'Caps', units: 2.0 },
  ],
  // Row 3 (15.0 units)
  [
    { id: 'ArrowUp', label: '↑', units: 1.0, accent: true },
    { id: 'ShiftRight', label: '↑', units: 1.65, accent: true },
    { id: 'Slash', label: '/', units: 1 },
    { id: 'Period', label: '.', units: 1 },
    { id: 'Comma', label: ',', units: 1 },
    { id: 'KeyM', label: 'M', units: 1 },
    { id: 'KeyN', label: 'N', units: 1 },
    { id: 'KeyB', label: 'B', units: 1 },
    { id: 'KeyV', label: 'V', units: 1 },
    { id: 'KeyC', label: 'C', units: 1 },
    { id: 'KeyX', label: 'X', units: 1 },
    { id: 'KeyZ', label: 'Z', units: 1 },
    { id: 'ShiftLeft', label: 'Shift', units: 2.35 },
  ],
  // Row 4 (15.0 units)
  [
    { id: 'ArrowRight', label: '→', units: 1.0, accent: true },
    { id: 'ArrowDown', label: '↓', units: 1.0, accent: true },
    { id: 'ArrowLeft', label: '←', units: 1.0, accent: true },
    { id: 'AltRight', label: 'Alt', units: 1.25 },
    { id: 'Space', label: '', units: 6.25 },
    { id: 'AltLeft', label: 'Alt', units: 1.25 },
    { id: 'MetaLeft', label: '❖', units: 1.35 },
    { id: 'ControlLeft', label: 'Ctrl', units: 1.9 },
  ],
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function projectPoint(bounds: KeyboardBounds, u: number, v: number): { x: number; y: number } {
  const y = lerp(bounds.topY, bounds.bottomY, v);
  const leftX = lerp(bounds.topLeftX, bounds.bottomLeftX, v);
  const rightX = lerp(bounds.topRightX, bounds.bottomRightX, v);
  return { x: lerp(leftX, rightX, u), y };
}

export function computeKeyboardGeometry(bounds: KeyboardBounds): {
  keys: KeyQuad[];
  byId: Map<string, KeyQuad>;
} {
  const keys: KeyQuad[] = [];
  const byId = new Map<string, KeyQuad>();
  const rowCount = KEY_ROWS.length;
  const rowGapV = 0.022;
  const keyGapU = 0.0045;

  for (let r = 0; r < rowCount; r++) {
    // Visual row 0 is at the bottom (closest to viewer), visual row 4 is at the top (closest to Momonga)
    const rowIdxFromTop = rowCount - 1 - r;
    const v0 = rowIdxFromTop / rowCount + rowGapV * 0.5;
    const v1 = (rowIdxFromTop + 1) / rowCount - rowGapV * 0.5;

    const specs = KEY_ROWS[r];
    const totalUnits = specs.reduce((acc, s) => acc + s.units, 0);
    let cursorUnits = 0;

    for (const spec of specs) {
      const u0 = cursorUnits / totalUnits + keyGapU * 0.5;
      const u1 = (cursorUnits + spec.units) / totalUnits - keyGapU * 0.5;
      cursorUnits += spec.units;

      const tl = projectPoint(bounds, u0, v0);
      const tr = projectPoint(bounds, u1, v0);
      const br = projectPoint(bounds, u1, v1);
      const bl = projectPoint(bounds, u0, v1);
      const cx = (tl.x + tr.x + br.x + bl.x) * 0.25;
      const cy = (tl.y + tr.y + br.y + bl.y) * 0.25;
      const uMid = (u0 + u1) * 0.5;

      const quad: KeyQuad = {
        id: spec.id,
        label: spec.label,
        row: r,
        accent: Boolean(spec.accent),
        side: uMid < 0.5 ? 'left' : 'right',
        corners: [tl, tr, br, bl],
        cx,
        cy,
        approxWidth: ((tr.x - tl.x) + (br.x - bl.x)) * 0.5,
        approxHeight: ((bl.y - tl.y) + (br.y - tr.y)) * 0.5,
      };
      keys.push(quad);
      byId.set(spec.id, quad);
    }
  }

  return { keys, byId };
}
