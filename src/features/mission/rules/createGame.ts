import type { CharacterId, CharacterState, GameState, MissionDef, Skill } from './types';

export function createGame(mission: MissionDef): GameState {
  const startingCharacter = (): CharacterState => ({
    health: mission.maxHealth,
    stepsCleared: 0,
    activity: 'idle',
    covered: false,
  });

  return {
    mission,
    turn: 1,
    focus: mission.focusPerTurn,
    trace: 0,
    characters: {
      awa: startingCharacter(),
      kai: startingCharacter(),
      luz: startingCharacter(),
      emil: startingCharacter(),
    },
    links: [],
    moments: [],
    mostRecentLender: null,
    hunterCity: null,
    syncUsed: false,
    syncedThisTurn: false,
    outcome: { status: 'playing' },
  };
}

/** The skill needed next, or `null` once the character is clear. */
export function currentStep(state: GameState, id: CharacterId): Skill | null {
  return state.mission.characters[id].steps[state.characters[id].stepsCleared] ?? null;
}
