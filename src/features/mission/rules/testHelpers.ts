import { applyAction, type PlayerAction } from './applyAction';
import type { CharacterId, CharacterState, GameState } from './types';

/** Applies the actions in order and throws the reason if one is blocked. */
export function play(state: GameState, ...actions: PlayerAction[]): GameState {
  return actions.reduce((current, action) => {
    const result = applyAction(current, action);
    if (!result.ok) throw new Error(result.reason);
    return result.state;
  }, state);
}

/** Returns the state with some of one character's fields replaced, to set up a situation. */
export function withCharacter(
  state: GameState,
  id: CharacterId,
  changes: Partial<CharacterState>,
): GameState {
  return {
    ...state,
    characters: { ...state.characters, [id]: { ...state.characters[id], ...changes } },
  };
}
