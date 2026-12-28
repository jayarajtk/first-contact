const KEY = 'first-contact.stars';

/** The stars won so far in this browser, or 0 if it keeps none that make sense. */
export function readStars(): number {
  try {
    const stars = Number(localStorage.getItem(KEY));
    return Number.isSafeInteger(stars) && stars > 0 ? stars : 0;
  } catch {
    // Some browsers refuse all storage in private windows. The game is just as playable.
    return 0;
  }
}

/** Adds to the stars kept in this browser and gives the new total. */
export function addStars(stars: number): number {
  const total = readStars() + stars;
  try {
    localStorage.setItem(KEY, String(total));
  } catch {
    // As above: they count until the page is closed.
  }
  return total;
}
