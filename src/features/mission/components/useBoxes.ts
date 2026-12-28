import { useEffect, useState, type RefObject } from 'react';
import type { Box, Size } from './litBoxes';

export type Seen = {
  window: Size;
  card: Size;
  /** Where each thing asked for is, or `null` for one that is not on screen. */
  boxes: (Box | null)[];
};

const NOTHING: Seen = { window: { width: 0, height: 0 }, card: { width: 0, height: 0 }, boxes: [] };

/**
 * Follows parts of the page round the window, by selector. It looks once a frame, because scenes
 * move, tremble, scroll and change with the device's shape, and no one event tells of them all.
 */
export function useBoxes(
  selectors: readonly string[],
  cardRef: RefObject<HTMLElement | null>,
): Seen {
  const [seen, setSeen] = useState(NOTHING);
  const wanted = selectors.join('|');

  useEffect(() => {
    const look = (): Seen => {
      const { clientWidth, clientHeight } = document.documentElement;
      const { offsetWidth = 0, offsetHeight = 0 } = cardRef.current ?? {};
      return {
        window: { width: clientWidth, height: clientHeight },
        card: { width: offsetWidth, height: offsetHeight },
        boxes: wanted.split('|').map(boxOf),
      };
    };
    let frame = 0;
    let last = '';
    const follow = () => {
      const now = look();
      const key = JSON.stringify(now);
      if (key !== last) setSeen(now);
      last = key;
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [wanted, cardRef]);

  return seen;
}

function boxOf(selector: string): Box | null {
  const found = selector === '' ? null : document.querySelector(selector);
  if (found === null) return null;
  const { x, y, width, height } = found.getBoundingClientRect();
  if (width === 0 || height === 0) return null;
  const [left, top] = [Math.round(x), Math.round(y)];
  return { x: left, y: top, width: Math.round(width), height: Math.round(height) };
}
