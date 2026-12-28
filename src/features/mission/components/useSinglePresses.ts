import { useEffect } from 'react';

/** Longer than most people take between the two presses of a double-click. */
const AGAIN_MS = 450;
/** How far a finger may stray between them. */
const AGAIN_PX = 30;

type Press = { x: number; y: number; at: number; button: Element | null };

/**
 * Ignores the second press of a double-click or double-tap when the first has put another button
 * under it. With `always`, for the tutorial, it is ignored even on the same button, since every
 * press there brings up another card to read.
 */
export function useSinglePresses(always: boolean): void {
  useEffect(() => {
    let last: Press | null = null;
    const ignoreRepeat = (event: MouseEvent) => {
      // From the keyboard, which goes where the focus is and cannot hit something else.
      if (event.detail === 0) return;
      const { clientX: x, clientY: y, timeStamp: at, target } = event;
      const button = target instanceof Element ? target.closest('button') : null;
      const again =
        last !== null && at - last.at < AGAIN_MS && Math.hypot(x - last.x, y - last.y) < AGAIN_PX;
      // The first button has gone and this one is in its place, so it is not what was aimed at.
      const replaced =
        last?.button?.isConnected === false && button !== null && covers(button, last);
      if (again && (always || replaced)) {
        event.preventDefault();
        event.stopPropagation();
      } else last = { x, y, at, button };
    };
    // Before any button hears of it.
    document.addEventListener('click', ignoreRepeat, { capture: true });
    return () => {
      document.removeEventListener('click', ignoreRepeat, { capture: true });
    };
  }, [always]);
}

function covers(button: Element, { x, y }: Press): boolean {
  const { left, right, top, bottom } = button.getBoundingClientRect();
  return x > left && x < right && y > top && y < bottom;
}
