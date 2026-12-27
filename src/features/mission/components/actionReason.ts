import { applyAction, type PlayerAction } from '../rules/applyAction';
import type { GameState } from '../rules/types';

/** Why the rules would block the action now, or `null` if they would allow it. */
export function actionReason(game: GameState, action: PlayerAction): string | null {
  const result = applyAction(game, action);
  return result.ok ? null : result.reason;
}
