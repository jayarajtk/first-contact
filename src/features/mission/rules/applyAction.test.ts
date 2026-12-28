import { describe, expect, it } from 'vitest';
import { applyAction, type PlayerAction } from './applyAction';
import { createGame } from './createGame';
import { FIRST_CONTACT } from './firstContact';
import { addLink, allConnected } from './links';
import { play, withCharacter } from './testHelpers';
import type { GameState, Link } from './types';

function newGame(): GameState {
  return createGame(FIRST_CONTACT);
}

const kaiFights: PlayerAction = { type: 'use', actor: 'kai' };
const luzBorrowsEmil: PlayerAction = { type: 'borrow', actor: 'luz', lender: 'emil' };

describe('use own skill', () => {
  it('clears the step, spends 1 Focus and adds no trace', () => {
    const g = play(newGame(), kaiFights);
    expect(g.focus).toBe(2);
    expect(g.trace).toBe(0);
    expect(g.characters.kai).toMatchObject({ stepsCleared: 1, activity: 'acted' });
    expect(g.outcome).toEqual({ status: 'playing' });
  });
});

describe('borrow', () => {
  it('clears the step, exposes the lender, links the pair and adds trace', () => {
    const g = play(newGame(), luzBorrowsEmil);
    expect(g.focus).toBe(2);
    expect(g.trace).toBe(15);
    expect(g.characters.luz).toMatchObject({ stepsCleared: 1, activity: 'acted' });
    expect(g.characters.emil).toMatchObject({ stepsCleared: 0, activity: 'lent' });
    expect(g.links).toEqual([['luz', 'emil']]);
    expect(g.mostRecentLender).toBe('emil');
  });

  it('is remembered by the step it cleared', () => {
    const g = play(newGame(), kaiFights, luzBorrowsEmil);
    expect(g.moments).toEqual([{ type: 'borrow', actor: 'luz', step: 0 }]);
  });

  it('adds no second link between the same pair', () => {
    const first = play(newGame(), luzBorrowsEmil);
    const nextTurn = withCharacter(
      withCharacter(first, 'luz', { activity: 'idle', stepsCleared: 0 }),
      'emil',
      { activity: 'idle' },
    );
    expect(play(nextTurn, luzBorrowsEmil).links).toEqual([['luz', 'emil']]);
  });

  it('takes the trace cost from the mission', () => {
    const g = createGame({ ...FIRST_CONTACT, borrowTrace: 20 });
    expect(play(g, luzBorrowsEmil).trace).toBe(20);
  });

  it('lets a clear character lend', () => {
    const g = withCharacter(newGame(), 'emil', { stepsCleared: 4 });
    expect(play(g, luzBorrowsEmil).characters.emil.activity).toBe('lent');
  });
});

describe('take cover', () => {
  it('covers a lender without changing their activity', () => {
    const g = play(newGame(), luzBorrowsEmil, { type: 'cover', target: 'emil' });
    expect(g.focus).toBe(1);
    expect(g.characters.emil).toMatchObject({ covered: true, activity: 'lent' });
  });

  it('covers a clear character', () => {
    const g = withCharacter(newGame(), 'awa', { stepsCleared: 3 });
    expect(play(g, { type: 'cover', target: 'awa' }).characters.awa).toMatchObject({
      covered: true,
      activity: 'idle',
    });
  });
});

describe('go quiet', () => {
  it.each([
    [45, 30],
    [10, 0],
  ])('takes trace from %i to %i', (before, after) => {
    const g = play({ ...newGame(), trace: before }, { type: 'quiet' });
    expect(g.trace).toBe(after);
    expect(g.focus).toBe(2);
  });
});

describe('Focus cost', () => {
  const costlyMission = { ...FIRST_CONTACT, actionFocus: 2 };

  it.each([
    kaiFights,
    luzBorrowsEmil,
    { type: 'cover', target: 'awa' },
    { type: 'quiet' },
  ] satisfies PlayerAction[])('takes the cost of $type from the mission', (action) => {
    const g = play({ ...createGame(costlyMission), trace: 45 }, action);
    expect(g.focus).toBe(1);
  });

  it('blocks an action when the Focus left does not cover its cost', () => {
    const g = play(createGame(costlyMission), kaiFights);
    expect(applyAction(g, luzBorrowsEmil)).toEqual({ ok: false, reason: 'Not enough Focus.' });
  });
});

describe('winning', () => {
  it('wins when the last step is cleared, even past the trace limit', () => {
    let g = withCharacter(newGame(), 'awa', { stepsCleared: 3 });
    g = withCharacter(g, 'kai', { stepsCleared: 4 });
    g = withCharacter(g, 'emil', { stepsCleared: 4 });
    g = withCharacter(g, 'luz', { stepsCleared: 2 });
    const won = play({ ...g, trace: 90 }, { type: 'borrow', actor: 'luz', lender: 'kai' });
    expect(won.trace).toBe(105);
    expect(won.outcome).toEqual({ status: 'won' });
  });
});

describe('immutability', () => {
  it.each([
    kaiFights,
    luzBorrowsEmil,
    { type: 'cover', target: 'awa' },
    { type: 'quiet' },
  ] satisfies PlayerAction[])('leaves the input state unchanged after $type', (action) => {
    const state = { ...newGame(), trace: 45 };
    const before = structuredClone(state);
    expect(applyAction(state, action).ok).toBe(true);
    expect(state).toEqual(before);
  });
});

describe('blocked actions', () => {
  function expectBlocked(state: GameState, action: PlayerAction, reason: string): void {
    expect(applyAction(state, action)).toEqual({ ok: false, reason });
  }

  it('blocks everything once the mission is over', () => {
    const g: GameState = { ...newGame(), focus: 0, outcome: { status: 'won' } };
    expectBlocked(g, kaiFights, 'The mission is over.');
  });

  it('blocks an action with no Focus left', () => {
    expectBlocked({ ...newGame(), focus: 0 }, kaiFights, 'Not enough Focus.');
  });

  it('blocks a clear actor', () => {
    const g = withCharacter(newGame(), 'awa', { stepsCleared: 3, activity: 'acted' });
    expectBlocked(g, { type: 'use', actor: 'awa' }, 'Awa is already clear.');
  });

  it('blocks an actor who already acted', () => {
    const g = withCharacter(newGame(), 'awa', { activity: 'acted' });
    expectBlocked(g, { type: 'use', actor: 'awa' }, 'Awa has already acted this turn.');
  });

  it('blocks an actor who already lent', () => {
    const g = withCharacter(newGame(), 'kai', { activity: 'lent' });
    expectBlocked(g, kaiFights, 'Kai has already lent this turn.');
  });

  it('blocks a lender who already lent', () => {
    const g = withCharacter(newGame(), 'kai', { activity: 'lent' });
    expectBlocked(
      g,
      { type: 'borrow', actor: 'awa', lender: 'kai' },
      'Kai has already lent this turn.',
    );
  });

  it('blocks a lender who already acted', () => {
    const g = play(newGame(), kaiFights);
    expectBlocked(
      g,
      { type: 'borrow', actor: 'awa', lender: 'kai' },
      'Kai has already acted this turn.',
    );
  });

  it('checks the actor before the lender', () => {
    const g = withCharacter(withCharacter(newGame(), 'awa', { activity: 'acted' }), 'kai', {
      activity: 'lent',
    });
    expectBlocked(
      g,
      { type: 'borrow', actor: 'awa', lender: 'kai' },
      'Awa has already acted this turn.',
    );
  });

  it('blocks an own skill that does not match', () => {
    expectBlocked(newGame(), { type: 'use', actor: 'awa' }, 'Awa needs Fight, not Treat.');
  });

  it("blocks a lender's skill that does not match", () => {
    expectBlocked(
      newGame(),
      { type: 'borrow', actor: 'awa', lender: 'luz' },
      'Awa needs Fight, but Luz has Slip.',
    );
  });

  it('blocks borrowing from yourself', () => {
    const g = withCharacter(newGame(), 'awa', { stepsCleared: 1 });
    expectBlocked(
      g,
      { type: 'borrow', actor: 'awa', lender: 'awa' },
      'Awa cannot borrow from themselves.',
    );
  });

  it('blocks covering someone already in cover', () => {
    const g = play(newGame(), { type: 'cover', target: 'emil' });
    expectBlocked(g, { type: 'cover', target: 'emil' }, 'Emil is already in cover.');
  });

  it('blocks going quiet with no trace', () => {
    expectBlocked(newGame(), { type: 'quiet' }, 'There is no trace to reduce.');
  });
});

describe('play', () => {
  it('throws the reason when an action is blocked', () => {
    expect(() => play(newGame(), kaiFights, kaiFights)).toThrow('Kai has already acted this turn.');
  });
});

describe('addLink', () => {
  it('stores a pair in character order', () => {
    expect(addLink([], 'emil', 'luz')).toEqual([['luz', 'emil']]);
  });

  it('ignores a pair already linked, in either order', () => {
    const links: readonly Link[] = [['luz', 'emil']];
    expect(addLink(links, 'emil', 'luz')).toEqual(links);
  });
});

describe('allConnected', () => {
  it.each<[string, readonly Link[], boolean]>([
    ['no links', [], false],
    [
      'two separate pairs',
      [
        ['awa', 'kai'],
        ['luz', 'emil'],
      ],
      false,
    ],
    [
      'a triangle leaving one out',
      [
        ['awa', 'kai'],
        ['awa', 'luz'],
        ['kai', 'luz'],
      ],
      false,
    ],
    [
      'a chain listed out of order',
      [
        ['luz', 'emil'],
        ['kai', 'luz'],
        ['awa', 'emil'],
      ],
      true,
    ],
    [
      'a star',
      [
        ['awa', 'emil'],
        ['kai', 'emil'],
        ['luz', 'emil'],
      ],
      true,
    ],
  ])('for %s is %s', (_name, links, expected) => {
    expect(allConnected(links)).toBe(expected);
  });
});
