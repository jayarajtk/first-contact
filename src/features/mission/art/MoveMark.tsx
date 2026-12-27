import type { JSX } from 'react';
import type { Move } from '../components/effects';
import styles from './MoveMark.module.css';

const MARKS: Record<Move, JSX.Element> = {
  // A blow landing.
  fight: <path d="M96 40l6 16 16-6-8 15 14 9-17 3 3 17-13-11-11 13-1-17-17-1 13-11-10-14 16 4z" />,
  // A glow with healing rising out of it.
  treat: (
    <>
      <circle cx="60" cy="80" r="46" opacity="0.45" />
      <path d="M22 50h6v-6h6v6h6v6h-6v6h-6v-6h-6zM84 34h6v-6h6v6h6v6h-6v6h-6v-6h-6zM88 78h5v-5h5v5h5v5h-5v5h-5v-5h-5z" />
    </>
  ),
  // The air left behind by a dodge.
  slip: <path d="M92 40h26v5H92zM84 58h34v5H84zM90 76h28v5H90zM82 94h36v5H82zM92 112h26v5H92z" />,
  // Code streaming upwards.
  hack: (
    <path d="M10 100h9v9h-9zM10 84h9v9h-9zM10 52h9v9h-9zM26 116h9v9h-9zM26 68h9v9h-9zM26 36h9v9h-9zM85 100h9v9h-9zM85 84h9v9h-9zM85 44h9v9h-9zM101 116h9v9h-9zM101 68h9v9h-9zM101 28h9v9h-9z" />
  ),
  // Everyone at once.
  sync: <circle cx="60" cy="72" r="44" fill="none" stroke="currentcolor" strokeWidth="7" />,
};

/** What a move looks like, over the person making it. It is only seen while it moves. */
export function MoveMark({ move }: { move: Move }): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 140"
      className={styles.mark}
      data-drawing={move}
      data-skill={move === 'sync' ? undefined : move}
    >
      {MARKS[move]}
    </svg>
  );
}
