import { useEffect, useRef, useState } from 'react';
import { suggestMove, type Suggestion } from '../rules/solveMission';
import type { GameState } from '../rules/types';

/** How long without a press before a move is suggested, and between one reminder and the next. */
const FIRST_MS = 20_000;
const AGAIN_MS = 15_000;
const MOST_PER_TURN = 3;

export type Nudge = { move: Suggestion; count: number };

/**
 * A move for a player who has stopped, until they make one. It waits while they are elsewhere:
 * on another tab or reading the rules.
 */
export function useNudge(
  game: GameState,
  active: boolean,
  onNudge: (move: Suggestion) => void,
): Nudge | null {
  const [nudge, setNudge] = useState<(Nudge & { game: GameState }) | null>(null);
  const given = useRef({ mission: game.mission, turn: game.turn, count: 0 });
  const heard = useRef(onNudge);
  useEffect(() => {
    heard.current = onNudge;
  });

  useEffect(() => {
    if (!active) return undefined;
    if (given.current.mission !== game.mission || given.current.turn !== game.turn) {
      given.current = { mission: game.mission, turn: game.turn, count: 0 };
    }
    let move: Suggestion | null = null;
    let timer = 0;
    const wait = (delay: number) => {
      window.clearTimeout(timer);
      if (given.current.count < MOST_PER_TURN) timer = window.setTimeout(suggest, delay);
    };
    const suggest = () => {
      if (document.hidden || document.querySelector('dialog[open]') !== null) {
        wait(FIRST_MS);
        return;
      }
      // Heard once. After that it is only seen, so it does not nag.
      const first = move === null;
      move ??= suggestMove(game);
      if (move === null) return;
      given.current.count += 1;
      setNudge({ game, move, count: given.current.count });
      if (first) heard.current(move);
      wait(AGAIN_MS);
    };
    const startAgain = () => {
      wait(FIRST_MS);
    };
    startAgain();
    document.addEventListener('pointerdown', startAgain);
    document.addEventListener('keydown', startAgain);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', startAgain);
      document.removeEventListener('keydown', startAgain);
    };
  }, [game, active]);

  // One for an earlier position is out of date.
  return active && nudge?.game === game ? { move: nudge.move, count: nudge.count } : null;
}
