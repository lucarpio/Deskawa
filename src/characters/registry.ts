import { MomongaCharacter } from './momonga/renderer';
import type { CharacterRenderer } from './types';

type CharacterFactory = () => CharacterRenderer;

const CHARACTER_FACTORIES: Record<string, CharacterFactory> = {
  momonga: () => new MomongaCharacter(),
};

export function createCharacterRenderer(id: string): CharacterRenderer {
  const factory = CHARACTER_FACTORIES[id] ?? CHARACTER_FACTORIES.momonga;
  return factory();
}

export function listCharacterIds(): string[] {
  return Object.keys(CHARACTER_FACTORIES);
}
