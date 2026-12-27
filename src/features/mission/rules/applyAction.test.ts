import { describe, expect, it } from 'vitest';
import { applyAction, type PlayerAction } from './applyAction';
import { createGame } from './createGame';
import { FIRST_CONTACT } from './firstContact';
import { addLink, allConnected } from './links';
import { play } from './testHelpers';
import type { CharacterId, CharacterState, GameState, Link } from './types';

function newGame(): GameState {
  return createGame(FIRST_CONTACT);
}

function withCharacter(
  state: GameState,
  id: CharacterId,
  changes: Partial<CharacterState>,
): GameState {
  return {
    ...state,
    characters: { ...state.characters, [id]: { ...state.characters[id], ...changes } },
  };
}

const renFights: PlayerAction = { type: 'use', actor: 'ren' };
const solBorrowsNils: PlayerAction = { type: 'borrow', actor: 'sol', lender: 'nils' };

describe('use own skill', () => {
  it('clears the step, spends 1 Focus and adds no trace', () => {
    const g = play(newGame(), renFights);
    expect(g.focus).toBe(2);
    expect(g.trace).toBe(0);
    expect(g.characters.ren).toMatchObject({ stepsCleared: 1, activity: 'acted' });
    expect(g.outcome).toEqual({ status: 'playing' });
  });
});

describe('borrow', () => {
  it('clears the step, exposes the lender, links the pair and adds trace', () => {
    const g = play(newGame(), solBorrowsNils);
    expect(g.focus).toBe(2);
    expect(g.trace).toBe(15);
    expect(g.characters.sol).toMatchObject({ stepsCleared: 1, activity: 'acted' });
    expect(g.characters.nils).toMatchObject({ stepsCleared: 0, activity: 'lent' });
    expect(g.links).toEqual([['sol', 'nils']]);
    expect(g.mostRecentLender).toBe('nils');
  });

  it('adds no second link between the same pair', () => {
    const first = play(newGame(), solBorrowsNils);
    const nextTurn = withCharacter(
      withCharacter(first, 'sol', { activity: 'idle', stepsCleared: 0 }),
      'nils',
      { activity: 'idle' },
    );
    expect(play(nextTurn, solBorrowsNils).links).toEqual([['sol', 'nils']]);
  });

  it('takes the trace cost from the mission', () => {
    const g = createGame({ ...FIRST_CONTACT, borrowTrace: 20 });
    expect(play(g, solBorrowsNils).trace).toBe(20);
  });

  it('lets a clear character lend', () => {
    const g = withCharacter(newGame(), 'nils', { stepsCleared: 4 });
    expect(play(g, solBorrowsNils).characters.nils.activity).toBe('lent');
  });
});

describe('take cover', () => {
  it('covers a lender without changing their activity', () => {
    const g = play(newGame(), solBorrowsNils, { type: 'cover', target: 'nils' });
    expect(g.focus).toBe(1);
    expect(g.characters.nils).toMatchObject({ covered: true, activity: 'lent' });
  });

  it('covers a clear character', () => {
    const g = withCharacter(newGame(), 'ada', { stepsCleared: 3 });
    expect(play(g, { type: 'cover', target: 'ada' }).characters.ada).toMatchObject({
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
    renFights,
    solBorrowsNils,
    { type: 'cover', target: 'ada' },
    { type: 'quiet' },
  ] satisfies PlayerAction[])('takes the cost of $type from the mission', (action) => {
    const g = play({ ...createGame(costlyMission), trace: 45 }, action);
    expect(g.focus).toBe(1);
  });

  it('blocks an action when the Focus left does not cover its cost', () => {
    const g = play(createGame(costlyMission), renFights);
    expect(applyAction(g, solBorrowsNils)).toEqual({ ok: false, reason: 'Not enough Focus.' });
  });
});

describe('winning', () => {
  it('wins when the last step is cleared, even past the trace limit', () => {
    let g = withCharacter(newGame(), 'ada', { stepsCleared: 3 });
    g = withCharacter(g, 'ren', { stepsCleared: 4 });
    g = withCharacter(g, 'nils', { stepsCleared: 4 });
    g = withCharacter(g, 'sol', { stepsCleared: 2 });
    const won = play({ ...g, trace: 90 }, { type: 'borrow', actor: 'sol', lender: 'ren' });
    expect(won.trace).toBe(105);
    expect(won.outcome).toEqual({ status: 'won' });
  });
});

describe('immutability', () => {
  it.each([
    renFights,
    solBorrowsNils,
    { type: 'cover', target: 'ada' },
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
    expectBlocked(g, renFights, 'The mission is over.');
  });

  it('blocks an action with no Focus left', () => {
    expectBlocked({ ...newGame(), focus: 0 }, renFights, 'Not enough Focus.');
  });

  it('blocks a clear actor', () => {
    const g = withCharacter(newGame(), 'ada', { stepsCleared: 3, activity: 'acted' });
    expectBlocked(g, { type: 'use', actor: 'ada' }, 'Ada is already clear.');
  });

  it('blocks an actor who already acted', () => {
    const g = withCharacter(newGame(), 'ada', { activity: 'acted' });
    expectBlocked(g, { type: 'use', actor: 'ada' }, 'Ada has already acted this turn.');
  });

  it('blocks an actor who already lent', () => {
    const g = withCharacter(newGame(), 'ren', { activity: 'lent' });
    expectBlocked(g, renFights, 'Ren has already lent this turn.');
  });

  it('blocks a lender who already lent', () => {
    const g = withCharacter(newGame(), 'ren', { activity: 'lent' });
    expectBlocked(
      g,
      { type: 'borrow', actor: 'ada', lender: 'ren' },
      'Ren has already lent this turn.',
    );
  });

  it('blocks a lender who already acted', () => {
    const g = play(newGame(), renFights);
    expectBlocked(
      g,
      { type: 'borrow', actor: 'ada', lender: 'ren' },
      'Ren has already acted this turn.',
    );
  });

  it('checks the actor before the lender', () => {
    const g = withCharacter(withCharacter(newGame(), 'ada', { activity: 'acted' }), 'ren', {
      activity: 'lent',
    });
    expectBlocked(
      g,
      { type: 'borrow', actor: 'ada', lender: 'ren' },
      'Ada has already acted this turn.',
    );
  });

  it('blocks an own skill that does not match', () => {
    expectBlocked(newGame(), { type: 'use', actor: 'ada' }, 'Ada needs Fight, not Treat.');
  });

  it("blocks a lender's skill that does not match", () => {
    expectBlocked(
      newGame(),
      { type: 'borrow', actor: 'ada', lender: 'sol' },
      'Ada needs Fight, but Sol has Slip.',
    );
  });

  it('blocks borrowing from yourself', () => {
    const g = withCharacter(newGame(), 'ada', { stepsCleared: 1 });
    expectBlocked(
      g,
      { type: 'borrow', actor: 'ada', lender: 'ada' },
      'Ada cannot borrow from themselves.',
    );
  });

  it('blocks covering someone already in cover', () => {
    const g = play(newGame(), { type: 'cover', target: 'nils' });
    expectBlocked(g, { type: 'cover', target: 'nils' }, 'Nils is already in cover.');
  });

  it('blocks going quiet with no trace', () => {
    expectBlocked(newGame(), { type: 'quiet' }, 'There is no trace to reduce.');
  });

  it('blocks Sync for now', () => {
    expect(applyAction(newGame(), { type: 'sync' }).ok).toBe(false);
  });
});

describe('play', () => {
  it('throws the reason when an action is blocked', () => {
    expect(() => play(newGame(), renFights, renFights)).toThrow('Ren has already acted this turn.');
  });
});

describe('addLink', () => {
  it('stores a pair in character order', () => {
    expect(addLink([], 'nils', 'sol')).toEqual([['sol', 'nils']]);
  });

  it('ignores a pair already linked, in either order', () => {
    const links: readonly Link[] = [['sol', 'nils']];
    expect(addLink(links, 'nils', 'sol')).toEqual(links);
  });
});

describe('allConnected', () => {
  it.each<[string, readonly Link[], boolean]>([
    ['no links', [], false],
    [
      'two separate pairs',
      [
        ['ada', 'ren'],
        ['sol', 'nils'],
      ],
      false,
    ],
    [
      'a triangle leaving one out',
      [
        ['ada', 'ren'],
        ['ada', 'sol'],
        ['ren', 'sol'],
      ],
      false,
    ],
    [
      'a chain listed out of order',
      [
        ['sol', 'nils'],
        ['ren', 'sol'],
        ['ada', 'nils'],
      ],
      true,
    ],
    [
      'a star',
      [
        ['ada', 'nils'],
        ['ren', 'nils'],
        ['sol', 'nils'],
      ],
      true,
    ],
  ])('for %s is %s', (_name, links, expected) => {
    expect(allConnected(links)).toBe(expected);
  });
});
