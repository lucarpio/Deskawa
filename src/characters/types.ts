import type { AppConfig, EmoteId, InputEventPayload, PaletteId } from '../shared/types';

export interface PaletteColors {
  id: PaletteId;
  outline: string;
  fur: string;
  furShadow: string;
  sky: string;
  skyShade: string;
  nose: string;
  blush: string;
  deskTop: string;
  deskRim: string;
  mousepad: string;
  mouseBody: string;
  keyboardFrame: string;
  keyboardBorder: string;
  keyCap: string;
  keyAccent: string;
  keyLabel: string;
  keyAccentLabel: string;
  keyGlow: string;
}

export interface CharacterRenderer {
  readonly id: string;
  readonly name: string;
  readonly baseWidth: number;
  readonly baseHeight: number;
  onInput(event: InputEventPayload, config: AppConfig): void;
  triggerEmote(emote: EmoteId): void;
  update(dt: number, config: AppConfig): void;
  render(ctx: CanvasRenderingContext2D, config: AppConfig): void;
}
