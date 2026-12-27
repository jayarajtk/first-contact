import { describe, expect, it } from 'vitest';
import type { PlayerAction } from '../rules/applyAction';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { sessionReducer, type SessionAction } from '../session/sessionReducer';
import { effectsOf } from './effects';

const start = createGame(FIRST_CONTACT);
const NOTHING = { scenes: {}, beam: null };

function effects(before: GameState, action: SessionAction) {
  return effectsOf(
    before,
    action,
    sessionReducer({ game: before, undoStack: [start] }, action).game,
  );
}
const played = (before: GameState, action: PlayerAction) =>
  effects(before, { type: 'play', action });

describe('effectsOf', () => {
  it('shows who a turn hurt, and how much', () => {
    expect(effects(start, { type: 'endTurn' })).toEqual({
      scenes: { ren: { type: 'hit', damage: 1 } },
      beam: null,
    });
    const lent = withCharacter(start, 'ren', { activity: 'lent' });
    expect(effects(lent, { type: 'endTurn' }).scenes.ren).toEqual({ type: 'hit', damage: 2 });
  });

  it('shows a strike that cover stopped, and no cover that stopped nothing', () => {
    const covered = withCharacter(withCharacter(start, 'ren', { covered: true }), 'ada', {
      covered: true,
    });
    expect(effects(covered, { type: 'endTurn' }).scenes).toEqual({ ren: { type: 'blocked' } });
  });

  it('shows a beam from the lender and a cleared step for the borrower', () => {
    expect(played(start, { type: 'borrow', actor: 'ada', lender: 'ren' })).toEqual({
      scenes: { ada: { type: 'cleared' } },
      beam: { from: 'ren', to: 'ada', skill: 'fight' },
    });
  });

  it('shows everyone who a Sync moved on', () => {
    const linked: GameState = {
      ...withCharacter(start, 'nils', { stepsCleared: FIRST_CONTACT.characters.nils.steps.length }),
      links: [
        ['ada', 'ren'],
        ['ren', 'sol'],
        ['sol', 'nils'],
      ],
    };
    expect(Object.keys(played(linked, { type: 'sync' }).scenes)).toEqual(['ada', 'ren', 'sol']);
  });

  it('shows nothing for an undo, a restart or a move that touches nobody', () => {
    expect(effects(start, { type: 'undo' })).toEqual(NOTHING);
    expect(effects(start, { type: 'restart', mission: FIRST_CONTACT })).toEqual(NOTHING);
    expect(played({ ...start, trace: 15 }, { type: 'quiet' })).toEqual(NOTHING);
  });
});
