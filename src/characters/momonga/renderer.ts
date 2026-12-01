import type { AppConfig, EmoteId, InputEventPayload } from '../../shared/types';
import type { CharacterRenderer, PaletteColors } from '../types';
import { getMomongaPalette } from './palettes';
import {
  createMomongaState,
  DESK_KEYBOARD_BOUNDS,
  handleMomongaInput,
  IDLE_RIGHT_PAW,
  MOUSEPAD_CENTER,
  triggerMomongaEmote,
  updateMomongaState,
  type MomongaState,
} from './state';

export class MomongaCharacter implements CharacterRenderer {
  public readonly id = 'momonga';
  public readonly name = 'Momonga';
  public readonly baseWidth = 420;
  public readonly baseHeight = 360;

  private readonly state: MomongaState = createMomongaState();

  public onInput(event: InputEventPayload, config: AppConfig): void {
    handleMomongaInput(this.state, event, config);
  }

  public triggerEmote(emote: EmoteId): void {
    triggerMomongaEmote(this.state, emote);
  }

  public update(dt: number, config: AppConfig): void {
    updateMomongaState(this.state, dt, config);
  }

  public render(ctx: CanvasRenderingContext2D, config: AppConfig): void {
    const palette = getMomongaPalette(config.palette);
    const s = this.state;

    ctx.save();
    if (config.mirror) {
      ctx.translate(this.baseWidth, 0);
      ctx.scale(-1, 1);
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const breath = Math.sin(s.time * 2.2) * 1.3;
    const headBob = Math.min(4.2, Math.max(-4.2, s.headBounce * 0.6));
    const headOffsetY = breath + headBob;
    const headTilt = s.lookX * 0.025 + s.rightPawDown * -0.018;

    // 1. Optional Sakura blossoms & falling petals behind Momonga
    if (config.props.sakuraPetals) {
      drawSakuraBackdrop(ctx, s, palette);
    }

    // 2. Fluffy sky-blue tail (borderless fluff + radial fur tick marks)
    drawFluffyTail(ctx, s, palette, headOffsetY);

    // 3. Optional yellow cushion / melonpan tucked behind left shoulder
    if (config.props.yellowCushion) {
      drawYellowCushion(ctx, palette);
    }

    // 4. Optional rice bowl behind right side of desk
    if (config.props.riceBowl) {
      drawRiceBowl(ctx, palette);
    }

    // 5. Momonga body & head + facial expression
    drawMomongaBodyAndHead(ctx, s, palette, headOffsetY, headTilt, config.mirror);

    // 6. Purple oval desk with 3D rim
    drawDesk(ctx, palette);

    // 7. Mousepad & white mouse (moves subtly with cursor)
    drawMouseAndPad(ctx, s, palette);

    // 8. Perspective inverted compact keyboard with cyan/mint key glow
    drawKeyboard(ctx, s, palette, config.mirror);

    // 9. Short chubby paws resting on mouse and reaching exact keys
    drawPaws(ctx, s, palette, headOffsetY);

    // 10. Sleepy Zzz bubbles if idle
    if (s.activeExpression === 'sleepy') {
      drawSleepyBubbles(ctx, s, palette, config.mirror);
    }

    ctx.restore();
  }
}

function drawSakuraBackdrop(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
): void {
  const drawFlower = (cx: number, cy: number, r: number, rot: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = '#fbcfe8';
    ctx.strokeStyle = '#d98aa5';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-r * 0.55, -r * 0.8, 0, -r);
      ctx.quadraticCurveTo(r * 0.55, -r * 0.8, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawFlower(52, 214, 17, 0.2);
  drawFlower(36, 246, 14, -0.35);
  drawFlower(374, 206, 16, 0.45);
  drawFlower(390, 238, 13, -0.2);

  for (const p of s.petals) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = '#f9a8d4';
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.2, 0, p.size);
    ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.2, 0, -p.size);
    ctx.fill();
    ctx.restore();
  }
}

function drawYellowCushion(ctx: CanvasRenderingContext2D, palette: PaletteColors): void {
  ctx.save();
  ctx.translate(64, 242);
  ctx.rotate(-0.22);
  ctx.fillStyle = '#f2cf66';
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#a87d28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -10);
  ctx.quadraticCurveTo(-4, 0, -10, 16);
  ctx.moveTo(4, -18);
  ctx.quadraticCurveTo(10, -2, 6, 16);
  ctx.moveTo(-22, 4);
  ctx.quadraticCurveTo(0, -4, 22, 2);
  ctx.stroke();
  ctx.restore();
}

function drawRiceBowl(ctx: CanvasRenderingContext2D, palette: PaletteColors): void {
  ctx.save();
  ctx.translate(356, 228);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-20, -20, 0, -22);
  ctx.quadraticCurveTo(20, -20, 22, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-7, -10, 3, 0.2, 2.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5, -12, 3, 0.4, 2.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(1, -5, 3, 0.1, 2.2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -1);
  ctx.quadraticCurveTo(-24, 22, 0, 23);
  ctx.quadraticCurveTo(24, 22, 26, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(-11, 21, 22, 5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFluffyTail(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
  headOffsetY: number,
): void {
  const sway = Math.sin(s.tailSwayPhase) * (0.04 + s.tailLift * 0.06);
  const angle = -0.05 - s.tailLift * 0.28 + sway;

  ctx.save();
  ctx.translate(268, 224 + headOffsetY * 0.4);
  ctx.rotate(angle);

  // Soft, unstroked sky-blue fluffy tail cloud (matching Images 1, 2 & 3)
  ctx.fillStyle = palette.sky;
  ctx.beginPath();
  ctx.moveTo(-14, 18);
  ctx.bezierCurveTo(-18, -76, 12, -148, 56, -152);
  ctx.bezierCurveTo(96, -154, 122, -110, 114, -56);
  ctx.bezierCurveTo(108, -10, 84, 26, 48, 36);
  ctx.bezierCurveTo(20, 44, -6, 36, -14, 18);
  ctx.closePath();
  ctx.fill();

  // Radial curved fur-tuft strokes around the tail perimeter
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 3.2;
  const tailTicks: Array<[number, number, number, number, number, number]> = [
    [14, -124, 19, -135, 25, -145],
    [32, -138, 40, -149, 49, -157],
    [54, -143, 64, -152, 74, -157],
    [76, -136, 86, -143, 97, -144],
    [94, -120, 105, -124, 115, -122],
    [104, -99, 115, -100, 124, -95],
    [108, -76, 119, -74, 127, -67],
    [107, -53, 117, -49, 124, -41],
    [102, -31, 112, -25, 118, -16],
    [93, -10, 102, -3, 107, 6],
    [81, 8, 89, 16, 93, 25],
    [66, 22, 73, 31, 75, 40],
    [48, 31, 53, 40, 54, 48],
    [28, 34, 31, 43, 31, 50],
  ];

  for (const [x0, y0, cx, cy, x1, y1] of tailTicks) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMomongaBodyAndHead(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
  headOffsetY: number,
  headTilt: number,
  mirrored: boolean,
): void {
  const isCrybaby = s.activeExpression === 'crybaby';
  const shiverX = isCrybaby ? Math.sin(s.time * 42) * 1.15 : 0;
  const shiverY = isCrybaby ? Math.cos(s.time * 37) * 0.85 : 0;

  ctx.save();
  ctx.translate(206 + shiverX, 184 + headOffsetY + shiverY);
  ctx.rotate(headTilt);

  // Soft white fur fill for torso + wide fluffy cheeks + head
  ctx.fillStyle = palette.fur;
  ctx.beginPath();
  ctx.moveTo(-76, 38);
  ctx.quadraticCurveTo(-88, 76, -80, 102);
  ctx.lineTo(80, 102);
  ctx.quadraticCurveTo(88, 76, 76, 38);
  ctx.quadraticCurveTo(106, 26, 108, -2);
  ctx.quadraticCurveTo(104, -52, 54, -72);
  ctx.quadraticCurveTo(0, -86, -54, -72);
  ctx.quadraticCurveTo(-104, -52, -108, -2);
  ctx.quadraticCurveTo(-106, 26, -76, 38);
  ctx.closePath();
  ctx.fill();

  // Ears: upright mitten-style in normal mode, drooped wide in crybaby mode (Image 2)
  if (isCrybaby) {
    drawDroopingCryEars(ctx, s, palette);
  } else {
    drawUprightEars(ctx, palette);
  }

  // Organic outline strokes with subtle breath gaps & fluffy tufts around cheeks/body
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 4.2;

  if (!isCrybaby) {
    // Top crown arc between ears (leaving clean breath gaps near ear bases like Images 1 & 3)
    ctx.beginPath();
    ctx.moveTo(-29, -73);
    ctx.quadraticCurveTo(0, -83, 29, -73);
    ctx.stroke();

    // Left & right temple arcs down to upper cheek tufts
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(side * 66, -64);
      ctx.quadraticCurveTo(side * 90, -52, side * 95, -24);
      ctx.stroke();
    }
  } else {
    // Wider top head arc when ears droop outward (Image 2)
    ctx.beginPath();
    ctx.moveTo(-48, -68);
    ctx.quadraticCurveTo(0, -83, 48, -68);
    ctx.stroke();
  }

  // Lower torso side curves tucked behind desk
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(side * 86, 46);
    ctx.quadraticCurveTo(side * 82, 74, side * 78, 96);
    ctx.stroke();
  }

  // Characteristic radiating fur tufts ("pelitos alrededor") on both cheeks & lower body (Images 1, 2, 3)
  drawCheekFurTufts(ctx, palette, isCrybaby);

  // Facial features
  drawFace(ctx, s, palette, mirrored);

  ctx.restore();
}

function drawUprightEars(ctx: CanvasRenderingContext2D, palette: PaletteColors): void {
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(side * 48, -86);
    ctx.rotate(side * 0.08);

    // White ear silhouette
    ctx.fillStyle = palette.fur;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 41, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer ear outline (open slightly at inner bottom base like Image 1 & 3)
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    if (side === -1) {
      ctx.ellipse(0, 0, 27, 41, 0, 0.35, Math.PI * 2 - 0.55);
    } else {
      ctx.ellipse(0, 0, 27, 41, 0, 0.55 - Math.PI, Math.PI - 0.35);
    }
    ctx.stroke();

    // Soft sky-blue inner ear shifted slightly outward
    ctx.fillStyle = palette.sky;
    ctx.beginPath();
    ctx.ellipse(side * 3, 3, 14, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner ear vertical fold + 2 small fur tuft lines (Images 1 & 3)
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(side * -7, -14);
    ctx.quadraticCurveTo(side * -4, 4, side * -8, 22);
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(side * -7, 13);
    ctx.lineTo(side * 4, 8);
    ctx.moveTo(side * -6, 19);
    ctx.lineTo(side * 6, 22);
    ctx.stroke();

    ctx.restore();
  }
}

function drawDroopingCryEars(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
): void {
  const earTremble = Math.sin(s.time * 36) * 0.04;
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(side * 80, -40);
    ctx.rotate(side * (1.22 + earTremble));

    // White drooped ear silhouette
    ctx.fillStyle = palette.fur;
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner pastel sky ear
    ctx.fillStyle = palette.sky;
    ctx.beginPath();
    ctx.ellipse(0, 6, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fold lines inside drooped ear (Image 2)
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.quadraticCurveTo(0, 3, 11, -3);
    ctx.moveTo(-4, 2);
    ctx.lineTo(-9, 10);
    ctx.moveTo(4, 2);
    ctx.lineTo(8, 10);
    ctx.stroke();

    // Shiver lines & dots beside drooped ears (Image 2)
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(side * 30, -14);
    ctx.quadraticCurveTo(side * 34, -4, side * 30, 8);
    ctx.stroke();
    ctx.fillStyle = palette.outline;
    for (const dy of [-22, 16, 23]) {
      ctx.beginPath();
      ctx.arc(side * 31, dy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawCheekFurTufts(
  ctx: CanvasRenderingContext2D,
  palette: PaletteColors,
  isCrybaby: boolean,
): void {
  ctx.strokeStyle = palette.outline;
  ctx.lineCap = 'round';

  for (const side of [-1, 1] as const) {
    // White puff underlay behind tufts so they stand out cleanly against tail/background
    ctx.fillStyle = palette.fur;
    ctx.beginPath();
    ctx.ellipse(side * 96, 12, 18, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5 radiating curved fur hairs on each cheek (exact Chiikawa Momonga look)
    ctx.lineWidth = 3.4;
    const cheekHairs: Array<[number, number, number, number, number, number]> = [
      [94, -18, 106, -21, 118, -19],
      [96, -5, 112, -5, 124, -1],
      [96, 9, 112, 12, 123, 18],
      [92, 23, 106, 28, 116, 36],
      [85, 36, 95, 42, 102, 50],
    ];

    for (const [x0, y0, cx, cy, x1, y1] of cheekHairs) {
      ctx.beginPath();
      ctx.moveTo(side * x0, y0);
      ctx.quadraticCurveTo(side * cx, cy, side * x1, y1);
      ctx.stroke();
    }

    // Extra shiver dots near lower cheeks in crybaby mode (Image 2)
    if (isCrybaby) {
      ctx.fillStyle = palette.outline;
      ctx.beginPath();
      ctx.arc(side * 116, 48, 1.5, 0, Math.PI * 2);
      ctx.arc(side * 110, 56, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
  mirrored: boolean,
): void {
  const expr = s.activeExpression;
  const eyeOffsetX = s.lookX * 3.5 * (mirrored ? -1 : 1);
  const eyeOffsetY = s.lookY * 2.2;

  // Eyebrows: short angled dashes (Image 1 & 2)
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 3.2;
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    if (expr === 'crybaby') {
      // Sad inward-tilted brows (Image 2)
      ctx.moveTo(side * 22, -33);
      ctx.lineTo(side * 30, -29);
    } else if (expr === 'happy') {
      ctx.moveTo(side * 22, -35);
      ctx.lineTo(side * 30, -37);
    } else {
      // Neutral/smug brows (Image 1)
      ctx.moveTo(side * 22, -29);
      ctx.lineTo(side * 30, -33);
    }
    ctx.stroke();
  }

  // Pink blushes + 4 diagonal lines ('////', matching Images 1, 2 & 3)
  for (const side of [-1, 1] as const) {
    const cx = side * 58;
    const cy = 18;
    ctx.fillStyle = palette.blush;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18.5, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const ox = (i - 1.5) * 5.2;
      ctx.beginPath();
      ctx.moveTo(cx + ox - 2.4, cy + 4.8);
      ctx.lineTo(cx + ox + 2.6, cy - 4.8);
      ctx.stroke();
    }
  }

  // Eyes
  const eyeY = -6;
  for (const side of [-1, 1] as const) {
    const ex = side * 33;
    ctx.save();
    ctx.translate(ex, eyeY);

    if (expr === 'sleepy') {
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.quadraticCurveTo(0, 9, 12, 2);
      ctx.stroke();
    } else if (expr === 'happy') {
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.quadraticCurveTo(0, -10, 12, 3);
      ctx.stroke();
    } else if (expr === 'crybaby') {
      drawCrybabyEye(ctx, side, palette);
    } else if (s.blinkAmount > 0.45) {
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-13, 1);
      ctx.quadraticCurveTo(0, 5, 13, 1);
      ctx.stroke();
    } else {
      // Exact neutral/smug Momonga eyes from Image 1
      const squashY = 1 - s.blinkAmount * 0.65;
      ctx.scale(1, squashY);

      // Thick dark outer oval with crisp white interior
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clip interior to draw the thick dark curved pupil band & lower white crescent
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 14.5, 12.5, 0, 0, Math.PI * 2);
      ctx.clip();

      // Thick dark curved middle-lower pupil band (Image 1)
      ctx.fillStyle = palette.outline;
      ctx.beginPath();
      ctx.moveTo(-16, 1 + eyeOffsetY * 0.6);
      ctx.quadraticCurveTo(eyeOffsetX * 0.7, 5 + eyeOffsetY * 0.6, 16, 1 + eyeOffsetY * 0.6);
      ctx.lineTo(16, 8 + eyeOffsetY * 0.6);
      ctx.quadraticCurveTo(eyeOffsetX * 0.7, 11 + eyeOffsetY * 0.6, -16, 8 + eyeOffsetY * 0.6);
      ctx.closePath();
      ctx.fill();

      // Upper dark ring fill behind top white shine for authentic Chiikawa contrast
      ctx.fillStyle = palette.outline;
      ctx.beginPath();
      ctx.ellipse(0, -2 + eyeOffsetY * 0.5, 16, 11, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Large bright top white highlight (Image 1)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(eyeOffsetX * 0.65, -4.5 + eyeOffsetY * 0.5, 10.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      if (expr === 'excited') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(5 + eyeOffsetX * 0.5, 8.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    ctx.restore();
  }

  // Soft pastel sky-blue nose without outline (Images 1, 2 & 3)
  ctx.fillStyle = palette.nose;
  ctx.beginPath();
  ctx.ellipse(0, 2, 11.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 3.4;
  if (expr === 'crybaby') {
    // Open trembling crying mouth from Image 2
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-11, 18);
    ctx.quadraticCurveTo(-5.5, 24, 0, 18);
    ctx.quadraticCurveTo(5.5, 24, 11, 18);
    ctx.quadraticCurveTo(10, 29, 3, 33);
    ctx.quadraticCurveTo(0, 34, -3, 32);
    ctx.quadraticCurveTo(-10, 29, -11, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small chin dot beneath crying mouth
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-2, 39);
    ctx.lineTo(2, 39);
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  if (expr === 'excited' || expr === 'happy') {
    ctx.moveTo(-12, 16);
    ctx.quadraticCurveTo(-6, 24, 0, 17);
    ctx.quadraticCurveTo(6, 24, 12, 16);
    ctx.stroke();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.moveTo(-6, 21);
    ctx.quadraticCurveTo(0, 31, 6, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Clean ':3' mouth (Image 1)
    ctx.moveTo(-12, 17);
    ctx.quadraticCurveTo(-6, 25, 0, 18);
    ctx.quadraticCurveTo(6, 25, 12, 17);
    ctx.stroke();
  }

  // Tiny chin curve
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4, 29);
  ctx.quadraticCurveTo(0, 31, 4, 29);
  ctx.stroke();
}

function drawCrybabyEye(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  palette: PaletteColors,
): void {
  // Overflowing tear stream spilling onto cheek (Image 2)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-9, 10);
  ctx.quadraticCurveTo(-12, 22, -6, 26);
  ctx.quadraticCurveTo(0, 29, 5, 22);
  ctx.quadraticCurveTo(10, 25, 12, 16);
  ctx.quadraticCurveTo(11, 10, 8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wide watery eye oval
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17.5, 12.5, side * -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 11, side * -0.06, 0, Math.PI * 2);
  ctx.clip();

  // Dark upper/middle pupil area with large white shine and wavy lower tear line
  ctx.fillStyle = palette.outline;
  ctx.beginPath();
  ctx.ellipse(0, 1, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Huge top white gleam
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, -3.5, 13, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wavy white water-line reflection near bottom
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-13, 5);
  ctx.quadraticCurveTo(-5, 8, 0, 5);
  ctx.quadraticCurveTo(6, 3, 13, 6);
  ctx.stroke();

  ctx.restore();
}

function drawDesk(ctx: CanvasRenderingContext2D, palette: PaletteColors): void {
  const cx = 210;
  const cy = 285;
  const rx = 186;
  const ry = 54;

  // 3D rim underside
  ctx.fillStyle = palette.deskRim;
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 9, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main desk top
  ctx.fillStyle = palette.deskTop;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawMouseAndPad(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
): void {
  // Oval mousepad
  ctx.save();
  ctx.translate(MOUSEPAD_CENTER.x, MOUSEPAD_CENTER.y + 4);
  ctx.rotate(-0.08);
  ctx.fillStyle = palette.mousepad;
  ctx.strokeStyle = 'rgba(43, 30, 28, 0.25)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Mouse position follows cursor smoothly on the mousepad
  const mx = MOUSEPAD_CENTER.x + (s.smoothCursorX - 0.5) * 24;
  const my = MOUSEPAD_CENTER.y + (s.smoothCursorY - 0.5) * 14 + s.mouseClickDip * 1.5;

  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(-0.12);

  ctx.fillStyle = palette.mouseBody;
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (s.mouseLeftDown) {
    ctx.fillStyle = palette.keyGlow;
    ctx.beginPath();
    ctx.ellipse(-5, 3, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s.mouseRightDown) {
    ctx.fillStyle = palette.keyGlow;
    ctx.beginPath();
    ctx.ellipse(5, 3, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(13, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 10.5);
  ctx.stroke();

  if (Math.abs(s.wheelPulse) > 0.1) {
    ctx.fillStyle = palette.keyGlow;
    ctx.beginPath();
    ctx.arc(0, 4 + s.wheelPulse * 1.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawKeyboard(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
  mirrored: boolean,
): void {
  const b = DESK_KEYBOARD_BOUNDS;
  const padX = 6;
  const padY = 4;

  // Outer 3D keyboard case
  ctx.fillStyle = palette.keyboardBorder;
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.topLeftX - padX, b.topY - padY + 4);
  ctx.lineTo(b.topRightX + padX, b.topY - padY + 4);
  ctx.lineTo(b.bottomRightX + padX, b.bottomY + padY + 5);
  ctx.lineTo(b.bottomLeftX - padX, b.bottomY + padY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Keyboard top bezel
  ctx.fillStyle = palette.keyboardFrame;
  ctx.beginPath();
  ctx.moveTo(b.topLeftX - padX, b.topY - padY);
  ctx.lineTo(b.topRightX + padX, b.topY - padY);
  ctx.lineTo(b.bottomRightX + padX, b.bottomY + padY);
  ctx.lineTo(b.bottomLeftX - padX, b.bottomY + padY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Keys
  for (const key of s.keyboard.keys) {
    const flash = s.keyFlash.get(key.id) ?? 0;
    const pressDip = flash * 1.8;

    const [tl, tr, br, bl] = key.corners;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y + pressDip);
    ctx.lineTo(tr.x, tr.y + pressDip);
    ctx.lineTo(br.x, br.y + pressDip);
    ctx.lineTo(bl.x, bl.y + pressDip);
    ctx.closePath();

    if (flash > 0.05) {
      ctx.fillStyle = palette.keyGlow;
    } else if (key.accent) {
      ctx.fillStyle = palette.keyAccent;
    } else {
      ctx.fillStyle = palette.keyCap;
    }
    ctx.fill();

    ctx.strokeStyle = palette.keyboardBorder;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (key.label) {
      ctx.save();
      ctx.translate(key.cx, key.cy + pressDip);
      if (mirrored) {
        ctx.scale(-1, 1);
      }
      ctx.rotate(Math.PI);
      const fontSize = key.label.length > 2 ? 6.0 : 7.6;
      ctx.font = `700 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle =
        key.accent && flash <= 0.05 ? palette.keyAccentLabel : palette.keyLabel;
      ctx.fillText(key.label, 0, 0.5);
      ctx.restore();
    }
  }
}

function drawPaws(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
  headOffsetY: number,
): void {
  // Short, chubby left arm/paw anchored closer to the desk
  const leftShoulderX = 132;
  const leftShoulderY = 234 + headOffsetY * 0.4;
  const leftPawY =
    s.leftPawY + (s.leftPawOnKeyboard < 0.5 ? s.mouseClickDip * 1.5 : 0);

  drawArmAndPaw(
    ctx,
    leftShoulderX,
    leftShoulderY,
    s.leftPawX,
    leftPawY,
    110,
    254,
    palette,
    false,
  );

  // Short, chubby right arm/paw (tucked near cheek at rest, reaching key on press)
  const rightShoulderX = 278;
  const rightShoulderY = 234 + headOffsetY * 0.4;
  const ctrlX =
    (IDLE_RIGHT_PAW.x + 8) * (1 - s.rightPawDown) +
    (s.rightPawX + 18) * s.rightPawDown;
  const ctrlY =
    (IDLE_RIGHT_PAW.y + 12) * (1 - s.rightPawDown) +
    244 * s.rightPawDown;

  const showCryPaw =
    s.activeExpression === 'crybaby' && s.rightPawDown < 0.35;

  drawArmAndPaw(
    ctx,
    rightShoulderX,
    rightShoulderY,
    s.rightPawX,
    s.rightPawY,
    ctrlX,
    ctrlY,
    palette,
    showCryPaw,
  );
}

function drawArmAndPaw(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  px: number,
  py: number,
  cx: number,
  cy: number,
  palette: PaletteColors,
  showCryFingers: boolean,
): void {
  // Unified short, chubby Chiikawa-style capsule paw (no separate wrist seam)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Thick brown outer contour
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 29;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(cx, cy, px, py);
  ctx.stroke();

  // Plump white inner arm & paw
  ctx.strokeStyle = palette.fur;
  ctx.lineWidth = 21;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(cx, cy, px, py);
  ctx.stroke();

  if (showCryFingers) {
    // Tiny curled paw-finger scallops when crying (Image 2)
    ctx.fillStyle = palette.fur;
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 2.4;
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.arc(px + dx, py - 8, 3.2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSleepyBubbles(
  ctx: CanvasRenderingContext2D,
  s: MomongaState,
  palette: PaletteColors,
  mirrored: boolean,
): void {
  const floatOffset = (s.time * 18) % 36;
  const items = [
    { x: 318, y: 118 - floatOffset * 0.6, size: 12, text: 'z' },
    { x: 338, y: 92 - floatOffset * 0.9, size: 16, text: 'Z' },
  ];
  for (const item of items) {
    ctx.save();
    ctx.translate(item.x, item.y);
    if (mirrored) ctx.scale(-1, 1);
    ctx.globalAlpha = Math.max(0.2, 1 - floatOffset / 36);
    ctx.font = `800 ${item.size}px "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = palette.sky;
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 2.5;
    ctx.strokeText(item.text, 0, 0);
    ctx.fillText(item.text, 0, 0);
    ctx.restore();
  }
}
