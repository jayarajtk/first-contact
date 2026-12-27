import { describe, expect, it } from 'vitest';
import { applyAction, type PlayerAction } from './applyAction';
import { createGame } from './createGame';
import { endTurn } from './endTurn';
import { FIRST_CONTACT } from './firstContact';
import { play } from './testHelpers';
import { CHARACTER_IDS, type GameState, type MissionDef } from './types';

function summary(state: GameState) {
  const { ada, ren, sol, nils } = state.characters;
  return {
    turn: state.turn,
    trace: state.trace,
    health: [ada.health, ren.health, sol.health, nils.health],
    hunter: state.hunterCity,
    outcome: state.outcome.status,
  };
}

describe('the worked example', () => {
  it('wins on turn 6', () => {
    let g = createGame(FIRST_CONTACT);
    const playTurn = (...actions: PlayerAction[]): void => {
      g = endTurn(play(g, ...actions));
      expect(g.focus).toBe(3);
    };

    playTurn(
      { type: 'use', actor: 'ren' },
      { type: 'borrow', actor: 'sol', lender: 'nils' },
      { type: 'cover', target: 'ren' },
    );
    expect(summary(g)).toEqual({
      turn: 2,
      trace: 15,
      health: [3, 3, 3, 3],
      hunter: null,
      outcome: 'playing',
    });

    playTurn(
      { type: 'borrow', actor: 'ada', lender: 'ren' },
      { type: 'use', actor: 'sol' },
      { type: 'use', actor: 'nils' },
    );
    expect(summary(g)).toEqual({
      turn: 3,
      trace: 30,
      health: [2, 3, 3, 3],
      hunter: null,
      outcome: 'playing',
    });

    playTurn(
      { type: 'use', actor: 'ada' },
      { type: 'borrow', actor: 'ren', lender: 'sol' },
      { type: 'cover', target: 'sol' },
    );
    expect(summary(g)).toEqual({
      turn: 4,
      trace: 45,
      health: [2, 2, 3, 3],
      hunter: null,
      outcome: 'playing',
    });

    playTurn({ type: 'sync' });
    expect(summary(g)).toEqual({
      turn: 5,
      trace: 75,
      health: [2, 2, 3, 3],
      hunter: 'sol',
      outcome: 'playing',
    });

    playTurn(
      { type: 'use', actor: 'ren' },
      { type: 'borrow', actor: 'nils', lender: 'ada' },
      { type: 'cover', target: 'ada' },
    );
    expect(summary(g)).toEqual({
      turn: 6,
      trace: 90,
      health: [2, 2, 3, 3],
      hunter: 'ada',
      outcome: 'playing',
    });

    // The last move wins at once, so turn 6 never ends.
    g = play(g, { type: 'use', actor: 'nils' });
    expect(summary(g)).toEqual({
      turn: 6,
      trace: 90,
      health: [2, 2, 3, 3],
      hunter: 'ada',
      outcome: 'won',
    });
  });
});

/** Turns after which the whole pattern of local strikes repeats. */
function strikePeriod(mission: MissionDef): number {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  return CHARACTER_IDS.reduce((period, id) => {
    const { strikeEvery } = mission.characters[id];
    return (period * strikeEvery) / gcd(period, strikeEvery);
  }, 1);
}

/** Visits every state reachable from the start with the given actions and ending turns. */
function reachableStates(mission: MissionDef, actions: readonly PlayerAction[]): GameState[] {
  const period = strikePeriod(mission);
  // The mission never changes, and turns a whole period apart play out the same.
  const key = (state: GameState): string =>
    JSON.stringify({ ...state, mission: undefined, turn: state.turn % period });

  const start = createGame(mission);
  const seen = new Set([key(start)]);
  const states = [start];
  // An array visits elements pushed during iteration, so this is a breadth-first search.
  for (const state of states) {
    if (state.outcome.status !== 'playing') continue;
    const successors = [endTurn(state)];
    for (const action of actions) {
      const result = applyAction(state, action);
      if (result.ok) successors.push(result.state);
    }
    for (const next of successors) {
      const nextKey = key(next);
      if (seen.has(nextKey)) continue;
      seen.add(nextKey);
      states.push(next);
    }
  }
  return states;
}

/** Every action but borrowing. A new type of action fails the type check until it is listed. */
const WITHOUT_BORROWING: Record<
  Exclude<PlayerAction['type'], 'borrow'>,
  readonly PlayerAction[]
> = {
  use: CHARACTER_IDS.map((actor) => ({ type: 'use', actor })),
  cover: CHARACTER_IDS.map((target) => ({ type: 'cover', target })),
  quiet: [{ type: 'quiet' }],
  sync: [{ type: 'sync' }],
};

function totalStepsCleared(state: GameState): number {
  return CHARACTER_IDS.reduce((total, id) => total + state.characters[id].stepsCleared, 0);
}

describe('without borrowing', () => {
  it('cannot be won', () => {
    const states = reachableStates(FIRST_CONTACT, Object.values(WITHOUT_BORROWING).flat());

    // Ren and Nils can each clear their first step alone, so the search did play the game.
    const most = states.reduce((max, state) => Math.max(max, totalStepsCleared(state)), 0);
    expect(most).toBe(2);
    expect(states.filter((state) => state.outcome.status === 'won')).toEqual([]);
  });
});
