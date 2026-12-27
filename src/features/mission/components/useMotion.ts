import { useState, useSyncExternalStore } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

/** Whether pictures move: as the player's system asks, until the player chooses. */
export function useMotion(): { moving: boolean; toggle: () => void } {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const moving = chosen ?? !reduced;
  return {
    moving,
    toggle: () => {
      setChosen(!moving);
    },
  };
}
