import { CHARACTER_IDS, type CharacterId, type CharacterState, type GameState } from './types';

export type StrikeResult = {
  characters: Record<CharacterId, CharacterState>;
  /** Health each character loses, which is never more than they had. */
  taken: Record<CharacterId, number>;
  /** Characters left with no health, in `CHARACTER_IDS` order. */
  captured: CharacterId[];
};

/** What a set of strikes does to the characters. */
export function resolveStrikes(
  state: GameState,
  damage: Record<CharacterId, number>,
): StrikeResult {
  const taken = (id: CharacterId): number => Math.min(damage[id], state.characters[id].health);
  const hurt = (id: CharacterId): CharacterState => {
    const character = state.characters[id];
    return { ...character, health: character.health - taken(id) };
  };
  const characters = { awa: hurt('awa'), kai: hurt('kai'), luz: hurt('luz'), emil: hurt('emil') };

  return {
    characters,
    taken: { awa: taken('awa'), kai: taken('kai'), luz: taken('luz'), emil: taken('emil') },
    captured: CHARACTER_IDS.filter((id) => characters[id].health === 0),
  };
}
