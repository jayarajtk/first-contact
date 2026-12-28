import { describe, expect, it } from 'vitest';
import { darkPath, joinOverlaps, placeCard, type Box } from './litBoxes';

const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height });
const apart = (a: Box, b: Box) =>
  a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

describe('joinOverlaps', () => {
  it('keeps boxes that are apart', () => {
    const boxes = [box(0, 0, 10, 10), box(20, 0, 10, 10)];
    expect(joinOverlaps(boxes)).toEqual(boxes);
  });

  it('joins boxes that overlap, and any that the joined box then reaches', () => {
    expect(joinOverlaps([box(0, 0, 10, 10), box(15, 0, 10, 5), box(5, 0, 12, 20)])).toEqual([
      box(0, 0, 25, 20),
    ]);
  });
});

describe('darkPath', () => {
  const partsOf = (path: string) => path.replace(/[\d.\s-]+/g, ' ');
  const window = { width: 300, height: 200 };

  it('has the same parts for any number of holes, so it can glide', () => {
    const none = partsOf(darkPath(window, [], 3));
    expect(partsOf(darkPath(window, [box(10, 10, 50, 50)], 3))).toBe(none);
    expect(partsOf(darkPath(window, [box(1, 1, 5, 5), box(90, 90, 30, 8)], 3))).toBe(none);
  });

  it('keeps its spare holes off the button, as Safari blocks a press on one', () => {
    const lit = box(10, 10, 50, 50);
    const path = darkPath(window, [lit], 4);
    const starts = [...path.matchAll(/M[\d.]+ ([\d.]+)/g)].map(([, y]) => Number(y));
    // The window's own outline, then the hole that is needed and three spares.
    expect(starts).toEqual([0, lit.y, lit.y, lit.y, lit.y]);
  });
});

describe('placeCard', () => {
  const window = { width: 360, height: 640 };
  const card = { width: 344, height: 150 };

  it('stays in the window, clear of what is lit', () => {
    const target = box(16, 440, 200, 44);
    const notices = [box(190, 150, 60, 50), box(280, 170, 60, 30)];

    const at = { ...placeCard(card, window, target, notices), ...card };

    for (const each of [target, ...notices]) expect(apart(at, each)).toBe(true);
    expect(at.x).toBeGreaterThanOrEqual(0);
    expect(at.x + at.width).toBeLessThanOrEqual(window.width);
    expect(at.y + at.height).toBeLessThanOrEqual(window.height);
  });

  it('covers something to notice before the button to press', () => {
    const target = box(0, 300, 360, 44);
    const notices = [box(0, 0, 360, 250), box(0, 400, 360, 240)];

    const at = { ...placeCard(card, window, target, notices), ...card };

    expect(apart(at, target)).toBe(true);
  });
});
