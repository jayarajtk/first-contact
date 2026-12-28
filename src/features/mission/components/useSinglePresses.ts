import { useEffect } from 'react';

/** Longer than most people take between the two presses of a double-click. */
const AGAIN_MS = 450;
/** How far a finger may stray between them. */
const AGAIN_PX = 30;

/**
 * Makes a double-click or double-tap count once while this is in use. Each tutorial press brings up
 * another card, and the second press would land on whatever is there now, such as Skip tutorial.
 */
export function useSinglePresses(): void {
  useEffect(() => {
    let last: { x: number; y: number; at: number } | null = null;
    const ignoreRepeat = (event: MouseEvent) => {
      // From the keyboard, which goes where the focus is and cannot hit something else.
      if (event.detail === 0) return;
      const { clientX: x, clientY: y, timeStamp: at } = event;
      const again =
        last !== null && at - last.at < AGAIN_MS && Math.hypot(x - last.x, y - last.y) < AGAIN_PX;
      if (again) {
        event.preventDefault();
        event.stopPropagation();
      } else last = { x, y, at };
    };
    // Before any button hears of it.
    document.addEventListener('click', ignoreRepeat, { capture: true });
    return () => {
      document.removeEventListener('click', ignoreRepeat, { capture: true });
    };
  }, []);
}
