import { applyAction, type PlayerAction } from './applyAction';
import { createGame, currentStep } from './createGame';
import { endTurn } from './endTurn';
import { CHARACTER_IDS, type GameState, type MissionDef } from './types';

/** How many of the best positions are followed from one turn to the next. */
const KEPT = 30;
/** Longer than any mission worth playing. */
const MAX_TURNS = 14;

/** A move, or ending the turn. */
export type Suggestion = PlayerAction | 'endTurn';

/** A position and the first thing done on the way to it, or `null` if nothing has been. */
type Position = { game: GameState; first: Suggestion | null };

/**
 * The turn on which a decent player could win, or `null` if no win was found. It follows only the
 * most promising positions, so it can miss a win or a faster one, but a win it finds is real.
 */
export function turnsToWin(mission: MissionDef): number | null {
  return search(createGame(mission)).turns;
}

/**
 * What to do next: the start of a win if one is found, and otherwise of the most promising turn.
 * `null` when the mission is over, or nothing helps.
 */
export function suggestMove(game: GameState): Suggestion | null {
  return isPlaying(game) ? search(game).first : null;
}

function search(start: GameState): { turns: number | null; first: Suggestion | null } {
  let positions: Position[] = [{ game: start, first: null }];
  let promising: Suggestion | null = null;
  for (let turn = 1; turn <= MAX_TURNS && positions.length > 0; turn += 1) {
    const reached = playOut(positions);
    if (!Array.isArray(reached)) return { turns: turn, first: reached.wonBy };
    positions = distinct(
      reached
        .map(({ game, first }) => ({ game: endTurn(game), first: first ?? ('endTurn' as const) }))
        .filter(({ game }) => isPlaying(game)),
    )
      .map((position) => ({ position, promise: promiseOf(position.game) }))
      .sort((a, b) => b.promise - a.promise)
      .slice(0, KEPT)
      .map(({ position }) => position);
    promising ??= positions[0]?.first ?? null;
  }
  return { turns: null, first: promising };
}

/** Every position that can be reached this turn, or how one of them was won. */
function playOut(positions: readonly Position[]): Position[] | { wonBy: Suggestion } {
  const reached = new Map(positions.map((position) => [keyOf(position.game), position]));
  // A Map visits entries added during iteration, so this follows every order of moves.
  for (const { game, first } of reached.values()) {
    for (const move of movesFrom(game)) {
      const result = applyAction(game, move);
      if (!result.ok) continue;
      if (result.state.outcome.status === 'won') return { wonBy: first ?? move };
      const key = keyOf(result.state);
      if (!reached.has(key)) reached.set(key, { game: result.state, first: first ?? move });
    }
  }
  return [...reached.values()];
}

/** Moves worth trying. `applyAction` refuses those that are not allowed. */
function movesFrom(game: GameState): PlayerAction[] {
  const { characters } = game.mission;
  const steps = CHARACTER_IDS.flatMap((actor): PlayerAction[] => {
    const step = currentStep(game, actor);
    const owner = CHARACTER_IDS.find((id) => characters[id].skill === step);
    if (owner === undefined) return [];
    return [owner === actor ? { type: 'use', actor } : { type: 'borrow', actor, lender: owner }];
  });
  const covers = CHARACTER_IDS.map((target): PlayerAction => ({ type: 'cover', target }));
  return [...steps, ...covers, { type: 'quiet' }, { type: 'sync' }];
}

/** A rough guess at how well a position is going. Only the order it gives matters. */
function promiseOf({ characters, links, mission, syncUsed, trace }: GameState): number {
  const stepsLeft = CHARACTER_IDS.reduce(
    (sum, id) => sum + mission.characters[id].steps.length - characters[id].stepsCleared,
    0,
  );
  const health = CHARACTER_IDS.reduce((sum, id) => sum + characters[id].health, 0);
  // Links only help towards a Sync that is still to come.
  const linked = syncUsed ? 0 : links.length;
  return -10 * stepsLeft + 4 * health + 3 * linked - trace / 12;
}

const isPlaying = (game: GameState): boolean => game.outcome.status === 'playing';

function distinct(positions: readonly Position[]): Position[] {
  return [...new Map(positions.map((position) => [keyOf(position.game), position])).values()];
}

/** Everything that can differ between two positions in the same turn. */
function keyOf(game: GameState): string {
  const { characters, focus, links, mostRecentLender, syncUsed, syncedThisTurn, trace } = game;
  // Links made in another order join the same people.
  const joined = links.map((pair) => pair.join('-')).sort();
  return JSON.stringify([
    characters,
    focus,
    joined,
    mostRecentLender,
    syncUsed,
    syncedThisTurn,
    trace,
  ]);
}
