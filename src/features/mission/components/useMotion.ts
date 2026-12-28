import { useState } from 'react';
import { useMedia } from './useMedia';

/** Whether pictures move: as the player's system asks, until the player chooses. */
export function useMotion(): { moving: boolean; toggle: () => void } {
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [chosen, setChosen] = useState<boolean | null>(null);
  const moving = chosen ?? !reduced;
  return {
    moving,
    toggle: () => {
      setChosen(!moving);
    },
  };
}
