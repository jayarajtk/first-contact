import { describe, expect, it } from 'vitest';
import type { PlayerAction } from '../rules/applyAction';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { sessionReducer, type SessionAction } from '../session/sessionReducer';
import { effectsOf, NO_EFFECTS, settled } from './effects';

const start = createGame(FIRST_CONTACT);
const NOTHING = NO_EFFECTS;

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
      ...NOTHING,
      scenes: { ren: { type: 'hit', damage: 1, by: ['crisis'] } },
    });
    const lent = withCharacter(start, 'ren', { activity: 'lent' });
    expect(effects(lent, { type: 'endTurn' }).scenes.ren).toEqual({
      type: 'hit',
      damage: 2,
      by: ['crisis'],
    });
  });

  it('shows a strike that cover stopped, and no cover that stopped nothing', () => {
    const covered = withCharacter(withCharacter(start, 'ren', { covered: true }), 'ada', {
      covered: true,
    });
    expect(effects(covered, { type: 'endTurn' }).scenes).toEqual({
      ren: { type: 'blocked', by: ['crisis'] },
    });
  });

  it('says when the hunter struck as well', () => {
    const hunted: GameState = { ...start, trace: 60, mostRecentLender: 'ren' };
    expect(effects(hunted, { type: 'endTurn' }).scenes.ren).toMatchObject({
      damage: 2,
      by: ['crisis', 'hunter'],
    });
  });

  it('shows a beam from the lender and a cleared step for the borrower', () => {
    expect(played(start, { type: 'borrow', actor: 'ada', lender: 'ren' })).toMatchObject({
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
    expect(played(start, { type: 'cover', target: 'ren' })).toEqual({
      ...NOTHING,
      shieldOn: 'ren',
    });
  });
});

describe('what arrives', () => {
  const traced: GameState = { ...start, trace: 45 };
  const borrow: PlayerAction = { type: 'borrow', actor: 'ada', lender: 'ren' };

  it('brings the hunter in once, and not again on undo', () => {
    expect(played(traced, borrow).hunterTo).toBe('ren');
    const hunted: GameState = { ...start, trace: 60, mostRecentLender: 'ren' };
    expect(played(hunted, { type: 'use', actor: 'ren' }).hunterTo).toBeNull();
    const undone = effectsOf(start, { type: 'undo' }, hunted);
    expect(undone).toEqual(NOTHING);
  });

  it('raises a shield for whoever has just taken cover', () => {
    expect(played(start, { type: 'cover', target: 'ren' }).shieldOn).toBe('ren');
  });
});

describe('settled', () => {
  it('keeps the result of a strike and drops everything that would play again', () => {
    const struck = effects(start, { type: 'endTurn' });
    expect(settled(struck)).toEqual({
      ...NOTHING,
      scenes: { ren: { type: 'hit', damage: 1, by: [], settled: true } },
    });
    const borrowed = played(start, { type: 'borrow', actor: 'ada', lender: 'ren' });
    expect(settled(borrowed)).toEqual(NOTHING);
  });
});

describe('who moves', () => {
  const moves = (before: GameState, action: PlayerAction) => played(before, action).moves;

  it('has one person use their own skill', () => {
    expect(moves(start, { type: 'use', actor: 'ren' })).toEqual({ ren: 'fight' });
  });

  it('has the lender and the borrower make the same move together', () => {
    expect(moves(start, { type: 'borrow', actor: 'ada', lender: 'ren' })).toEqual({
      ada: 'fight',
      ren: 'fight',
    });
  });

  it('has all four move for a Sync, and nobody for cover', () => {
    const linked: GameState = {
      ...start,
      links: [
        ['ada', 'ren'],
        ['ren', 'sol'],
        ['sol', 'nils'],
      ],
    };
    expect(moves(linked, { type: 'sync' })).toEqual({
      ada: 'sync',
      ren: 'sync',
      sol: 'sync',
      nils: 'sync',
    });
    expect(moves(start, { type: 'cover', target: 'ren' })).toEqual({});
  });

  it('marks going quiet, which nobody in particular does', () => {
    const quiet = played({ ...start, trace: 15 }, { type: 'quiet' });
    expect(quiet).toEqual({ ...NOTHING, quiet: true });
  });
});
