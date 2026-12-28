import type { CharacterId, CrisisId } from './types';

/** What each person can be caught in. The first of each is First Contact's. */
export const CRISES_OF: Record<CharacterId, readonly CrisisId[]> = {
  ada: ['clinic', 'ferry', 'lift'],
  ren: ['match', 'rooftops', 'gym'],
  sol: ['vault', 'tunnel', 'train'],
  nils: ['building', 'cableCar', 'serverRoom'],
};
