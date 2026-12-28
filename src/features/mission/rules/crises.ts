import type { CharacterId, CrisisId } from './types';

/** What each person can be caught in. The first of each is First Contact's. */
export const CRISES_OF: Record<CharacterId, readonly CrisisId[]> = {
  awa: ['clinic', 'ferry', 'lift'],
  kai: ['match', 'rooftops', 'gym'],
  luz: ['vault', 'tunnel', 'train'],
  emil: ['building', 'cableCar', 'serverRoom'],
};
