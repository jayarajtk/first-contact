import type { CSSProperties, JSX } from 'react';
import styles from './FocusFlight.module.css';

type Point = { x: number; y: number };

/** The Focus just spent: where each dot was, and what it was spent on. */
export type Flight = { from: readonly Point[]; to: Point };

/** Where some Focus goes, or `null` if there is nothing to see. `spent` is the dots' places in the row. */
export function flightOf(
  dots: readonly Element[],
  spent: readonly number[],
  target: Element | null | undefined,
): Flight | null {
  const from = spent.map((dot) => dots[dot]).filter((dot) => dot !== undefined);
  if (from.length === 0 || !target) return null;
  return { from: from.map(middleOf), to: middleOf(target) };
}

function middleOf(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

/** Dots on their way from the status bar. They are only seen while they move. */
export function FocusFlight({ flight }: { flight: Flight }): JSX.Element {
  const { from, to } = flight;
  return (
    <div aria-hidden="true" data-drawing="flight" className={styles.flight}>
      {from.map(({ x, y }, dot) => {
        const path: CSSProperties & Record<`--${string}`, string> = {
          left: `${String(x)}px`,
          top: `${String(y)}px`,
          '--across': `${String(to.x - x)}px`,
          '--down': `${String(to.y - y)}px`,
        };
        return <span key={dot} className={styles.dot} style={path} />;
      })}
    </div>
  );
}
