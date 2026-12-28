import { describe, expect, it } from 'vitest';
import type { PlayerAction } from '../rules/applyAction';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { sessionReducer, type SessionAction } from '../session/sessionReducer';
import { effectsOf, everyoneSafe, NO_EFFECTS, settled } from './effects';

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
      scenes: {
        awa: { type: 'unhurt' },
        kai: { type: 'hit', damage: 1, by: ['crisis'] },
        luz: { type: 'unhurt' },
        emil: { type: 'unhurt' },
      },
      order: ['awa', 'luz', 'emil', 'kai'],
    });
    const lent = withCharacter(start, 'kai', { activity: 'lent' });
    expect(effects(lent, { type: 'endTurn' }).scenes.kai).toEqual({
      type: 'hit',
      damage: 2,
      by: ['crisis'],
    });
  });

  it('shows a strike that cover stopped, and no cover that stopped nothing', () => {
    const covered = withCharacter(withCharacter(start, 'kai', { covered: true }), 'awa', {
      covered: true,
    });
    expect(effects(covered, { type: 'endTurn' }).scenes).toMatchObject({
      awa: { type: 'unhurt' },
      kai: { type: 'blocked', by: ['crisis'] },
    });
  });

  it('says when the hunter struck as well', () => {
    const hunted: GameState = { ...start, trace: 60, mostRecentLender: 'kai' };
    expect(effects(hunted, { type: 'endTurn' }).scenes.kai).toMatchObject({
      damage: 2,
      by: ['crisis', 'hunter'],
    });
  });

  it('shows a beam from the lender and a cleared step for the borrower', () => {
    expect(played(start, { type: 'borrow', actor: 'awa', lender: 'kai' })).toMatchObject({
      scenes: { awa: { type: 'cleared' } },
      beam: { from: 'kai', to: 'awa', skill: 'fight' },
    });
  });

  it('shows everyone who a Sync moved on', () => {
    const linked: GameState = {
      ...withCharacter(start, 'emil', { stepsCleared: FIRST_CONTACT.characters.emil.steps.length }),
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    };
    expect(Object.keys(played(linked, { type: 'sync' }).scenes)).toEqual(['awa', 'kai', 'luz']);
  });

  it('shows nothing for an undo, a restart or a move that touches nobody', () => {
    expect(effects(start, { type: 'undo' })).toEqual(NOTHING);
    expect(effects(start, { type: 'restart', mission: FIRST_CONTACT })).toEqual(NOTHING);
    expect(played(start, { type: 'cover', target: 'kai' })).toEqual({
      ...NOTHING,
      shieldOn: 'kai',
    });
  });
});

describe('what arrives', () => {
  const traced: GameState = { ...start, trace: 45 };
  const borrow: PlayerAction = { type: 'borrow', actor: 'awa', lender: 'kai' };

  it('brings the hunter in once, and not again on undo', () => {
    expect(played(traced, borrow).hunterTo).toBe('kai');
    const hunted: GameState = { ...start, trace: 60, mostRecentLender: 'kai' };
    expect(played(hunted, { type: 'use', actor: 'kai' }).hunterTo).toBeNull();
    const undone = effectsOf(start, { type: 'undo' }, hunted);
    expect(undone).toEqual(NOTHING);
  });

  it('raises a shield for whoever has just taken cover', () => {
    expect(played(start, { type: 'cover', target: 'kai' }).shieldOn).toBe('kai');
  });
});

describe('settled', () => {
  it('keeps the result of a strike and drops everything that would play again', () => {
    const struck = effects(start, { type: 'endTurn' });
    expect(settled(struck)).toEqual({
      ...NOTHING,
      scenes: {
        awa: { type: 'unhurt', settled: true },
        kai: { type: 'hit', damage: 1, by: [], settled: true },
        luz: { type: 'unhurt', settled: true },
        emil: { type: 'unhurt', settled: true },
      },
    });
    const borrowed = played(start, { type: 'borrow', actor: 'awa', lender: 'kai' });
    expect(settled(borrowed)).toEqual(NOTHING);
  });
});

describe('who moves', () => {
  const moves = (before: GameState, action: PlayerAction) => played(before, action).moves;

  it('has one person use their own skill', () => {
    expect(moves(start, { type: 'use', actor: 'kai' })).toEqual({ kai: 'fight' });
  });

  it('has the lender and the borrower make the same move together', () => {
    expect(moves(start, { type: 'borrow', actor: 'awa', lender: 'kai' })).toEqual({
      awa: 'fight',
      kai: 'fight',
    });
  });

  it('has all four move for a Sync, and nobody for cover', () => {
    const linked: GameState = {
      ...start,
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    };
    expect(moves(linked, { type: 'sync' })).toEqual({
      awa: 'sync',
      kai: 'sync',
      luz: 'sync',
      emil: 'sync',
    });
    expect(moves(start, { type: 'cover', target: 'kai' })).toEqual({});
  });

  it('marks going quiet, which nobody in particular does', () => {
    const quiet = played({ ...start, trace: 15 }, { type: 'quiet' });
    expect(quiet).toEqual({ ...NOTHING, quiet: true });
  });
});

describe('the end of a turn', () => {
  const steps = FIRST_CONTACT.characters.emil.steps.length;

  it('goes through everyone in order, and ends on whoever was hurt most', () => {
    const quiet = { ...start, turn: 5 };
    expect(effects(quiet, { type: 'endTurn' }).order.at(-1)).toBe('kai');
    const covered = withCharacter(start, 'kai', { covered: true });
    expect(effects(covered, { type: 'endTurn' }).order).toEqual(['awa', 'kai', 'luz', 'emil']);
  });

  it('tells someone out of danger from someone who was only not struck', () => {
    const out = withCharacter(start, 'emil', { stepsCleared: steps });
    expect(effects(out, { type: 'endTurn' }).scenes).toMatchObject({
      awa: { type: 'unhurt' },
      emil: { type: 'free' },
    });
  });

  it('knows when nobody was hurt', () => {
    const covered = withCharacter(start, 'kai', { covered: true });
    expect(everyoneSafe(effects(covered, { type: 'endTurn' }))).toBe(true);
    expect(everyoneSafe(effects(start, { type: 'endTurn' }))).toBe(false);
    expect(everyoneSafe(played(start, { type: 'use', actor: 'kai' }))).toBe(false);
    expect(everyoneSafe(settled(effects(covered, { type: 'endTurn' })))).toBe(false);
  });
});
