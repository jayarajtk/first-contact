import { applyAction, type PlayerAction } from './applyAction';
import type { GameState } from './types';

/** Applies the actions in order and throws the reason if one is blocked. */
export function play(state: GameState, ...actions: PlayerAction[]): GameState {
  return actions.reduce((current, action) => {
    const result = applyAction(current, action);
    if (!result.ok) throw new Error(result.reason);
    return result.state;
  }, state);
}
