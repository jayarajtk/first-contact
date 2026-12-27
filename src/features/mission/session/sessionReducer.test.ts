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

const adaBorrowsFromRen: SessionAction = {
  type: 'play',
  action: { type: 'borrow', actor: 'ada', lender: 'ren' },
};
const solBorrowsFromNils: SessionAction = {
  type: 'play',
  action: { type: 'borrow', actor: 'sol', lender: 'nils' },
};
const renUsesFight: SessionAction = { type: 'play', action: { type: 'use', actor: 'ren' } };
const coverRen: SessionAction = { type: 'play', action: { type: 'cover', target: 'ren' } };
const goQuiet: SessionAction = { type: 'play', action: { type: 'quiet' } };
const endTurn: SessionAction = { type: 'endTurn' };
const undo: SessionAction = { type: 'undo' };

function run(state: SessionState, ...actions: SessionAction[]): SessionState {
  return actions.reduce(sessionReducer, state);
}

/** A session in which Ren using Fight clears the last step of the mission. */
function oneStepFromWinning(): SessionState {
  const game = CHARACTER_IDS.reduce<GameState>((current, id) => {
    const { length } = FIRST_CONTACT.characters[id].steps;
    return withCharacter(current, id, { stepsCleared: id === 'ren' ? length - 1 : length });
  }, createGame(FIRST_CONTACT));
  // Ren's last step is Fight, which is Ren's own skill.
  return { ...createSession(FIRST_CONTACT), game };
}

describe('createSession', () => {
  it('starts a new game with nothing to undo or report', () => {
    expect(createSession(FIRST_CONTACT)).toEqual({
      game: createGame(FIRST_CONTACT),
      undoStack: [],
      lastAction: null,
      notice: null,
    });
  });
});

describe('play', () => {
  it('applies the move and remembers the game before it', () => {
    const start = createSession(FIRST_CONTACT);

    const state = run(start, adaBorrowsFromRen);

    expect(state.game.links).toEqual([['ada', 'ren']]);
    expect(state.undoStack).toEqual([start.game]);
    expect(state.lastAction).toEqual({ type: 'borrow', actor: 'ada', lender: 'ren' });
  });

  it('reports why a move is blocked and changes nothing else', () => {
    const before = run(createSession(FIRST_CONTACT), renUsesFight);

    const state = run(before, renUsesFight);

    expect(state.notice).toBe('Ren has already acted this turn.');
    expect(state.game).toBe(before.game);
    expect(state.undoStack).toBe(before.undoStack);
    expect(state.lastAction).toBe(before.lastAction);
  });

  it('clears the notice on the next successful move', () => {
    const blocked = run(createSession(FIRST_CONTACT), goQuiet);

    const state = run(blocked, renUsesFight);

    expect(blocked.notice).toBe('There is no trace to reduce.');
    expect(state.notice).toBeNull();
  });

  it('empties the undo stack on the winning move', () => {
    const covered = run(oneStepFromWinning(), coverRen);

    const state = run(covered, renUsesFight);

    expect(covered.undoStack).toHaveLength(1);
    expect(state.game.outcome).toEqual({ status: 'won' });
    expect(state.undoStack).toEqual([]);
  });

  it('reports that the mission is over after it ends', () => {
    const won = run(oneStepFromWinning(), renUsesFight);

    const state = run(won, goQuiet);

    expect(state.notice).toBe('The mission is over.');
    expect(state.game).toBe(won.game);
  });
});

describe('endTurn', () => {
  it('starts the next turn and empties the undo stack', () => {
    const state = run(createSession(FIRST_CONTACT), renUsesFight, endTurn);

    expect(state.game.turn).toBe(2);
    expect(state.undoStack).toEqual([]);
    expect(state.lastAction).toEqual({ type: 'endTurn' });
  });

  it('clears the notice', () => {
    const state = run(createSession(FIRST_CONTACT), goQuiet, endTurn);

    expect(state.notice).toBeNull();
  });

  it('changes nothing once the mission is over', () => {
    const won = run(oneStepFromWinning(), renUsesFight, goQuiet);

    expect(run(won, endTurn)).toBe(won);
  });
});

describe('undo', () => {
  it('restores the starting game after two moves, including links and trace', () => {
    const start = createSession(FIRST_CONTACT);
    const moved = run(start, adaBorrowsFromRen, solBorrowsFromNils);

    const state = run(moved, undo, undo);

    expect(moved.game.links).toHaveLength(2);
    expect(moved.game.trace).toBeGreaterThan(0);
    expect(state.game).toEqual(createGame(FIRST_CONTACT));
    expect(state.undoStack).toEqual([]);
  });

  it('takes back only the most recent move', () => {
    const afterOne = run(createSession(FIRST_CONTACT), adaBorrowsFromRen);

    const state = run(afterOne, solBorrowsFromNils, undo);

    expect(state.game).toBe(afterOne.game);
    expect(state.undoStack).toEqual(afterOne.undoStack);
  });

  it('clears the last action and the notice', () => {
    const state = run(createSession(FIRST_CONTACT), renUsesFight, renUsesFight, undo);

    expect(state.lastAction).toBeNull();
    expect(state.notice).toBeNull();
  });

  it('changes nothing when there is no move to take back', () => {
    const state = run(createSession(FIRST_CONTACT), goQuiet);

    expect(run(state, undo)).toBe(state);
  });

  it('cannot reach back past the end of a turn', () => {
    const state = run(createSession(FIRST_CONTACT), renUsesFight, endTurn);

    expect(run(state, undo)).toBe(state);
  });

  it('cannot take back the winning move or any move before it', () => {
    const covered = run(oneStepFromWinning(), coverRen);

    const won = run(covered, renUsesFight);

    expect(covered.undoStack).toHaveLength(1);
    expect(won.game.outcome).toEqual({ status: 'won' });
    expect(run(won, undo)).toBe(won);
  });
});

describe('restart', () => {
  it('returns a new session for the same mission', () => {
    const played = run(createSession(FIRST_CONTACT), adaBorrowsFromRen, endTurn, goQuiet, goQuiet);

    const state = run(played, { type: 'restart' });

    expect(state).toEqual(createSession(FIRST_CONTACT));
    expect(state.game.mission).toBe(played.game.mission);
  });
});
