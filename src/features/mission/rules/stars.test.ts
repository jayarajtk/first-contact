import { describe, expect, it } from 'vitest';
import { starsFor, turnsToNextStar } from './stars';

describe('starsFor', () => {
  it.each([
    [6, 3],
    [7, 3],
    [8, 2],
    [9, 2],
    [10, 1],
    [30, 1],
  ])('gives a win in %i turns against a target of 7 %i stars', (turns, stars) => {
    expect(starsFor(turns, 7)).toBe(stars);
  });
});

describe('turnsToNextStar', () => {
  it.each([
    [7, 0],
    [8, 1],
    [9, 2],
    [10, 1],
    [12, 3],
  ])('says a win in %i turns against a target of 7 was %i too many', (turns, sooner) => {
    expect(turnsToNextStar(turns, 7)).toBe(sooner);
  });

  it('is always just enough for one more star', () => {
    for (let turns = 8; turns < 20; turns += 1) {
      const next = turns - turnsToNextStar(turns, 7);
      expect(starsFor(next, 7)).toBe(starsFor(turns, 7) + 1);
      expect(starsFor(next + 1, 7)).toBe(starsFor(turns, 7));
    }
  });
});
