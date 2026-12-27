import { currentStep } from './createGame';
import type { CharacterId, GameState } from './types';

export type Forecast = {
  traceLoss: boolean;
  /** Where the hunter will be after this end of turn. */
  hunterCity: CharacterId | null;
  /** Damage before limiting to remaining health. */
  damage: Record<CharacterId, number>;
};

/** What ending the turn now would do. */
export function forecast(state: GameState): Forecast {
  const traceLoss = state.trace >= state.mission.lossAt;
  // A trace loss ends the mission before the hunter moves or anyone is struck.
  const hunterCity = traceLoss ? state.hunterCity : nextHunterCity(state);
  const spared = traceLoss || state.syncedThisTurn;
  const damageTo = (id: CharacterId): number => (spared ? 0 : strikeTotal(state, id, hunterCity));

  return {
    traceLoss,
    hunterCity,
    damage: {
      ada: damageTo('ada'),
      ren: damageTo('ren'),
      sol: damageTo('sol'),
      nils: damageTo('nils'),
    },
  };
}

export type StrikeSources = {
  /** The character's own crisis. */
  local: boolean;
  hunter: boolean;
};

/** Which strikes reach a character at the end of this turn, before cover or Sync. */
function strikeSources(
  state: GameState,
  id: CharacterId,
  hunterCity: CharacterId | null,
): StrikeSources {
  return { local: turnsUntilStrike(state, id) === 0, hunter: hunterCity === id };
}

/**
 * What captured a character. `lost` is the state `endTurn` returns for a capture, which keeps
 * the turn, the hunter's city and whether the character was exposed.
 */
export function captureCause(
  lost: GameState,
  id: CharacterId,
): StrikeSources & { exposed: boolean } {
  return {
    ...strikeSources(lost, id, lost.hunterCity),
    exposed: lost.characters[id].activity === 'lent',
  };
}

/** Turns until the next local strike: 0 means this turn, `null` means the character is clear. */
export function turnsUntilStrike(state: GameState, id: CharacterId): number | null {
  if (currentStep(state, id) === null) return null;
  const { strikeEvery, strikeOffset } = state.mission.characters[id];
  return (strikeOffset - (state.turn % strikeEvery) + strikeEvery) % strikeEvery;
}

function nextHunterCity(state: GameState): CharacterId | null {
  return state.trace >= state.mission.hunterAt ? state.mostRecentLender : null;
}

/** Damage from the local and hunter strikes on a character, after cover and exposure. */
function strikeTotal(state: GameState, id: CharacterId, hunterCity: CharacterId | null): number {
  const { activity, covered } = state.characters[id];
  if (covered) return 0;
  const { local, hunter } = strikeSources(state, id, hunterCity);
  const strikes = Number(local) + Number(hunter);
  const multiplier = activity === 'lent' ? state.mission.exposedMultiplier : 1;
  return strikes * state.mission.strikeDamage * multiplier;
}
