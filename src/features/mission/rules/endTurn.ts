import { forecast, type Forecast } from './forecast';
import { CHARACTER_IDS, type CharacterId, type CharacterState, type GameState } from './types';

/**
 * Resolves the end of the turn as `forecast` predicts it. A lost mission keeps its turn number.
 * A mission that is already over is returned unchanged.
 */
export function endTurn(state: GameState): GameState {
  if (state.outcome.status !== 'playing') return state;

  const { traceLoss, hunterCity, damage } = forecast(state);
  if (traceLoss) return { ...state, outcome: { status: 'lost', reason: 'trace' } };

  const struck: GameState = { ...state, hunterCity, characters: applyDamage(state, damage) };
  const captured = CHARACTER_IDS.filter((id) => struck.characters[id].health === 0);
  if (captured.length > 0) {
    return { ...struck, outcome: { status: 'lost', reason: 'captured', captured } };
  }
  return startNextTurn(struck);
}

function applyDamage(
  state: GameState,
  damage: Forecast['damage'],
): Record<CharacterId, CharacterState> {
  const hurt = (id: CharacterId): CharacterState => {
    const character = state.characters[id];
    return { ...character, health: Math.max(0, character.health - damage[id]) };
  };
  return { ada: hurt('ada'), ren: hurt('ren'), sol: hurt('sol'), nils: hurt('nils') };
}

function startNextTurn(state: GameState): GameState {
  const rested = (id: CharacterId): CharacterState => ({
    ...state.characters[id],
    activity: 'idle',
    covered: false,
  });
  return {
    ...state,
    turn: state.turn + 1,
    focus: state.mission.focusPerTurn,
    characters: {
      ada: rested('ada'),
      ren: rested('ren'),
      sol: rested('sol'),
      nils: rested('nils'),
    },
    syncedThisTurn: false,
  };
}
