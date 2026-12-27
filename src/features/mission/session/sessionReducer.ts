import { applyAction, type PlayerAction } from '../rules/applyAction';
import { createGame } from '../rules/createGame';
import { endTurn } from '../rules/endTurn';
import type { GameState, MissionDef } from '../rules/types';

export type SessionState = {
  game: GameState;
  /** The game before each move made this turn, most recent last. */
  undoStack: readonly GameState[];
  lastAction: PlayerAction | { type: 'endTurn' } | null;
  /** Why the last move was blocked, or `null`. */
  notice: string | null;
};

export type SessionAction =
  | { type: 'play'; action: PlayerAction }
  | { type: 'endTurn' }
  | { type: 'undo' }
  | { type: 'restart' };

export function createSession(mission: MissionDef): SessionState {
  return { game: createGame(mission), undoStack: [], lastAction: null, notice: null };
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'play':
      return play(state, action.action);
    case 'endTurn':
      return finishTurn(state);
    case 'undo':
      return undoMove(state);
    case 'restart':
      return createSession(state.game.mission);
  }
}

function play(state: SessionState, action: PlayerAction): SessionState {
  const result = applyAction(state.game, action);
  if (!result.ok) return { ...state, notice: result.reason };

  // A move that ends the mission is final.
  const over = result.state.outcome.status !== 'playing';
  return {
    game: result.state,
    undoStack: over ? [] : [...state.undoStack, state.game],
    lastAction: action,
    notice: null,
  };
}

function finishTurn(state: SessionState): SessionState {
  if (state.game.outcome.status !== 'playing') return state;
  return {
    game: endTurn(state.game),
    undoStack: [],
    lastAction: { type: 'endTurn' },
    notice: null,
  };
}

/** The stack is empty once the mission is over, so a finished mission cannot be undone. */
function undoMove(state: SessionState): SessionState {
  const previous = state.undoStack.at(-1);
  if (previous === undefined) return state;
  return {
    game: previous,
    undoStack: state.undoStack.slice(0, -1),
    lastAction: null,
    notice: null,
  };
}
