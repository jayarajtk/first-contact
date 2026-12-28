import { describe, expect, it } from 'vitest';

import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import { CHARACTER_IDS, type GameState } from '../rules/types';

import {
  createSession,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from './sessionReducer';

const awaBorrowsFromKai: SessionAction = {
  type: 'play',
  action: { type: 'borrow', actor: 'awa', lender: 'kai' },
};
const luzBorrowsFromEmil: SessionAction = {
  type: 'play',
  action: { type: 'borrow', actor: 'luz', lender: 'emil' },
};
const kaiUsesFight: SessionAction = { type: 'play', action: { type: 'use', actor: 'kai' } };
const coverKai: SessionAction = { type: 'play', action: { type: 'cover', target: 'kai' } };
const goQuiet: SessionAction = { type: 'play', action: { type: 'quiet' } };
const endTurn: SessionAction = { type: 'endTurn' };
const undo: SessionAction = { type: 'undo' };

function run(state: SessionState, ...actions: SessionAction[]): SessionState {
  return actions.reduce(sessionReducer, state);
}

/** A session in which Kai using Fight clears the last step of the mission. */
function oneStepFromWinning(): SessionState {
  const game = CHARACTER_IDS.reduce<GameState>((current, id) => {
    const { length } = FIRST_CONTACT.characters[id].steps;
    return withCharacter(current, id, { stepsCleared: id === 'kai' ? length - 1 : length });
  }, createGame(FIRST_CONTACT));
  // Kai's last step is Fight, which is Kai's own skill.
  return { ...createSession(FIRST_CONTACT), game };
}

describe('createSession', () => {
  it('starts a new game with nothing to undo', () => {
    expect(createSession(FIRST_CONTACT)).toEqual({
      game: createGame(FIRST_CONTACT),
      undoStack: [],
    });
  });
});

describe('play', () => {
  it('applies the move and remembers the game before it', () => {
    const start = createSession(FIRST_CONTACT);

    const state = run(start, awaBorrowsFromKai);

    expect(state.game.links).toEqual([['awa', 'kai']]);
    expect(state.undoStack).toEqual([start.game]);
  });

  it('changes nothing when a move is blocked', () => {
    const before = run(createSession(FIRST_CONTACT), kaiUsesFight);

    expect(run(before, kaiUsesFight)).toBe(before);
  });

  it('empties the undo stack on the winning move', () => {
    const covered = run(oneStepFromWinning(), coverKai);

    const state = run(covered, kaiUsesFight);

    expect(covered.undoStack).toHaveLength(1);
    expect(state.game.outcome).toEqual({ status: 'won' });
    expect(state.undoStack).toEqual([]);
  });

  it('changes nothing after the mission ends', () => {
    const won = run(oneStepFromWinning(), kaiUsesFight);

    expect(run(won, goQuiet)).toBe(won);
  });
});

describe('endTurn', () => {
  it('starts the next turn and empties the undo stack', () => {
    const state = run(createSession(FIRST_CONTACT), kaiUsesFight, endTurn);

    expect(state.game.turn).toBe(2);
    expect(state.undoStack).toEqual([]);
  });

  it('changes nothing once the mission is over', () => {
    const won = run(oneStepFromWinning(), kaiUsesFight, goQuiet);

    expect(run(won, endTurn)).toBe(won);
  });
});

describe('undo', () => {
  it('restores the starting game after two moves, including links and trace', () => {
    const start = createSession(FIRST_CONTACT);
    const moved = run(start, awaBorrowsFromKai, luzBorrowsFromEmil);

    const state = run(moved, undo, undo);

    expect(moved.game.links).toHaveLength(2);
    expect(moved.game.trace).toBeGreaterThan(0);
    expect(state.game).toEqual(createGame(FIRST_CONTACT));
    expect(state.undoStack).toEqual([]);
  });

  it('takes back only the most recent move', () => {
    const afterOne = run(createSession(FIRST_CONTACT), awaBorrowsFromKai);

    const state = run(afterOne, luzBorrowsFromEmil, undo);

    expect(state.game).toBe(afterOne.game);
    expect(state.undoStack).toEqual(afterOne.undoStack);
  });

  it('changes nothing when there is no move to take back', () => {
    const state = run(createSession(FIRST_CONTACT), goQuiet);

    expect(run(state, undo)).toBe(state);
  });

  it('cannot reach back past the end of a turn', () => {
    const state = run(createSession(FIRST_CONTACT), kaiUsesFight, endTurn);

    expect(run(state, undo)).toBe(state);
  });

  it('cannot take back the winning move or any move before it', () => {
    const covered = run(oneStepFromWinning(), coverKai);

    const won = run(covered, kaiUsesFight);

    expect(covered.undoStack).toHaveLength(1);
    expect(won.game.outcome).toEqual({ status: 'won' });
    expect(run(won, undo)).toBe(won);
  });
});

describe('restart', () => {
  it('returns a new session for the same mission', () => {
    const played = run(createSession(FIRST_CONTACT), awaBorrowsFromKai, endTurn, goQuiet, goQuiet);

    const state = run(played, { type: 'restart', mission: played.game.mission });

    expect(state).toEqual(createSession(FIRST_CONTACT));
    expect(state.game.mission).toBe(played.game.mission);
  });

  it('can start another mission instead', () => {
    const other = { ...FIRST_CONTACT, title: 'Another' };
    const played = run(createSession(FIRST_CONTACT), awaBorrowsFromKai);

    expect(run(played, { type: 'restart', mission: other })).toEqual(createSession(other));
  });
});
