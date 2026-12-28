import { forecast } from './forecast';
import { resolveStrikes } from './resolveStrikes';
import type { CharacterId, CharacterState, GameState } from './types';

/**
 * Resolves the end of the turn as `forecast` predicts it. A lost mission keeps its turn number.
 * A mission that is already over is returned unchanged.
 */
export function endTurn(state: GameState): GameState {
  if (state.outcome.status !== 'playing') return state;

  const { traceLoss, hunterCity, damage } = forecast(state);
  if (traceLoss) return { ...state, outcome: { status: 'lost', reason: 'trace' } };

  const { characters, captured } = resolveStrikes(state, damage);
  const struck: GameState = { ...state, hunterCity, characters };
  if (captured.length > 0) {
    return { ...struck, outcome: { status: 'lost', reason: 'captured', captured } };
  }
  return startNextTurn(struck);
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
      awa: rested('awa'),
      kai: rested('kai'),
      luz: rested('luz'),
      emil: rested('emil'),
    },
    syncedThisTurn: false,
  };
}
