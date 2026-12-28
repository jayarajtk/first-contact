import { useMedia } from './useMedia';

/**
 * `wide` is the full board, in one column where there is no room for two. The others are for phones,
 * with one person's moves at a time.
 */
export type Layout = 'wide' | 'portrait' | 'landscape';

export function useLayout(): Layout {
  // Sizes are in em, which follow the player's own text size. Where larger text would not fit a board
  // of fixed height, `wide` takes over, as it can grow as long as it needs to.
  const portrait = useMedia(
    '(min-width: 19.5em) and (max-width: 63.99em) and (orientation: portrait)',
  );
  // Only for touch, as a zoomed desktop window is this shape too and has a column of its own.
  const landscape = useMedia(
    '(min-width: 40em) and (max-width: 63.99em) and (orientation: landscape) and (pointer: coarse)',
  );
  if (portrait) return 'portrait';
  return landscape ? 'landscape' : 'wide';
}
