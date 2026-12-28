import { describe, expect, it } from 'vitest';
import { applyAction } from './applyAction';
import { createGame } from './createGame';
import { endTurn } from './endTurn';
import { FIRST_CONTACT } from './firstContact';
import { suggestMove, turnsToWin } from './solveMission';
import { withCharacter } from './testHelpers';
import type { GameState } from './types';

/** Does only what is suggested until the mission is over. */
function followed(start: GameState): GameState {
  let game = start;
  for (let moves = 0; moves < 60 && game.outcome.status === 'playing'; moves += 1) {
    const move = suggestMove(game);
    if (move === null) throw new Error('No suggestion.');
    if (move === 'endTurn') game = endTurn(game);
    else {
      const result = applyAction(game, move);
      if (!result.ok) throw new Error(result.reason);
      game = result.state;
    }
  }
  return game;
}

describe('suggestMove', () => {
  it('wins about as fast as the target when it is always followed', () => {
    const won = followed(createGame(FIRST_CONTACT));
    expect(won.outcome.status).toBe('won');
    expect(won.turn).toBeLessThanOrEqual((turnsToWin(FIRST_CONTACT) ?? 0) + 1);
  });

  it('takes a win that is there to be taken', () => {
    const all = { awa: 3, kai: 4, luz: 3, emil: 4 };
    let game = createGame(FIRST_CONTACT);
    for (const id of ['awa', 'luz', 'emil'] as const) {
      game = withCharacter(game, id, { stepsCleared: all[id] });
    }
    game = withCharacter(game, 'kai', { stepsCleared: 3 });
    expect(suggestMove(game)).toEqual({ type: 'use', actor: 'kai' });
  });

  it('still says something when no win is in sight, and nothing once it is over', () => {
    const start = createGame({ ...FIRST_CONTACT, focusPerTurn: 1, strikeDamage: 3 });
    expect(suggestMove(start)).not.toBeNull();
    expect(suggestMove({ ...start, outcome: { status: 'won' } })).toBeNull();
  });

  it('ends the turn once there is no Focus left', () => {
    expect(suggestMove({ ...createGame(FIRST_CONTACT), focus: 0 })).toBe('endTurn');
  });
});
