import { applyAction, type PlayerAction } from './applyAction';
import { createGame, currentStep } from './createGame';
import { endTurn } from './endTurn';
import { CHARACTER_IDS, type GameState, type MissionDef } from './types';

/** How many of the best positions are followed from one turn to the next. */
const KEPT = 30;
/** Longer than any mission worth playing. */
const MAX_TURNS = 14;

/**
 * The turn on which a decent player could win, or `null` if no win was found. It follows only the
 * most promising positions, so it can miss a win or a faster one, but a win it finds is real.
 */
export function turnsToWin(mission: MissionDef): number | null {
  let positions = [createGame(mission)];
  for (let turn = 1; turn <= MAX_TURNS && positions.length > 0; turn += 1) {
    const reached = playOut(positions);
    if (reached === 'won') return turn;
    positions = distinct(reached.map(endTurn).filter(isPlaying))
      .map((game) => ({ game, promise: promiseOf(game) }))
      .sort((a, b) => b.promise - a.promise)
      .slice(0, KEPT)
      .map(({ game }) => game);
  }
  return null;
}

/** Every position that can be reached this turn, or `'won'` if one of them wins. */
function playOut(positions: readonly GameState[]): GameState[] | 'won' {
  const reached = new Map(positions.map((game) => [keyOf(game), game]));
  // A Map visits entries added during iteration, so this follows every order of moves.
  for (const game of reached.values()) {
    for (const move of movesFrom(game)) {
      const result = applyAction(game, move);
      if (!result.ok) continue;
      if (result.state.outcome.status === 'won') return 'won';
      const key = keyOf(result.state);
      if (!reached.has(key)) reached.set(key, result.state);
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

function distinct(games: readonly GameState[]): GameState[] {
  return [...new Map(games.map((game) => [keyOf(game), game])).values()];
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
