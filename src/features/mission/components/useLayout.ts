import { useMedia } from './useMedia';

/** `wide` is the full board. The others are for phones, with one person's moves at a time. */
export type Layout = 'wide' | 'portrait' | 'landscape';

export function useLayout(): Layout {
  const portrait = useMedia('(max-width: 1023px) and (orientation: portrait)');
  // Only for touch, as a zoomed desktop window is this shape too and has a column of its own.
  const landscape = useMedia(
    '(min-width: 640px) and (max-width: 1023px) and (orientation: landscape) and (pointer: coarse)',
  );
  if (portrait) return 'portrait';
  return landscape ? 'landscape' : 'wide';
}
