/** Three for meeting the target, two for a win this close to it, and one for any other. */
const CLOSE = 2;

export type Stars = 1 | 2 | 3;

export function starsFor(turns: number, target: number): Stars {
  if (turns <= target) return 3;
  return turns <= target + CLOSE ? 2 : 1;
}

/** How many turns sooner a win would have earned one more star, or 0 with all three. */
export function turnsToNextStar(turns: number, target: number): number {
  switch (starsFor(turns, target)) {
    case 3:
      return 0;
    case 2:
      return turns - target;
    case 1:
      return turns - target - CLOSE;
  }
}
