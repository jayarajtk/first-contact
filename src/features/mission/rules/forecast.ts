import { currentStep } from './createGame';
import { CHARACTER_IDS, type CharacterId, type GameState } from './types';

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
      awa: damageTo('awa'),
      kai: damageTo('kai'),
      luz: damageTo('luz'),
      emil: damageTo('emil'),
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

export type StrikeOutlook = {
  /** Turns until the next local strike, as `turnsUntilStrike` gives them. */
  localIn: number | null;
  /** Whether the hunter will strike this character at the end of this turn. */
  hunter: boolean;
  /** Whether cover or Sync stops every strike on them this turn. */
  blocked: boolean;
};

/** What a character has coming. Damage is left to `forecast`. */
export function strikeOutlook(state: GameState, id: CharacterId): StrikeOutlook {
  const { traceLoss, hunterCity } = forecast(state);
  return {
    localIn: turnsUntilStrike(state, id),
    hunter: !traceLoss && hunterCity === id,
    blocked: state.characters[id].covered || state.syncedThisTurn,
  };
}

/** How close someone is to being hurt: `critical` when the coming strike would capture them. */
export type Risk = 'calm' | 'wary' | 'now' | 'critical';

export function riskTo(state: GameState, id: CharacterId): Risk {
  const { localIn, hunter, blocked } = strikeOutlook(state, id);
  if (blocked) return 'calm';
  if (forecast(state).damage[id] >= state.characters[id].health) return 'critical';
  if (localIn === 0 || hunter) return 'now';
  return localIn === 1 ? 'wary' : 'calm';
}

/** Whether spending the Focus left on going quiet would bring the trace below the limit. */
export function canQuietBelowLimit({ mission, focus, trace }: GameState): boolean {
  const moves = Math.floor(focus / mission.actionFocus);
  return trace - moves * mission.quietTrace < mission.lossAt;
}

/**
 * What captured a character. `lost` is the state `endTurn` returns for a capture, which keeps
 * the turn, the hunter's city and whether the character was exposed.
 */
export function captureCause(
  lost: GameState,
  id: CharacterId,
): StrikeSources & { exposed: boolean; damage: number } {
  return {
    ...strikeSources(lost, id, lost.hunterCity),
    damage: strikeTotal(lost, id, lost.hunterCity),
    exposed: lost.characters[id].activity === 'lent',
  };
}

/** Who needs attention first: whoever would be captured, then hurt most, then struck soonest. */
export function mostInDanger(state: GameState): CharacterId {
  const { damage } = forecast(state);
  const danger = (id: CharacterId) => [
    Number(damage[id] >= state.characters[id].health),
    damage[id],
    -(turnsUntilStrike(state, id) ?? Infinity),
  ];
  return CHARACTER_IDS.reduce((worst, id) => (isGreater(danger(id), danger(worst)) ? id : worst));
}

/** Compares the first numbers that differ. */
function isGreater(a: number[], b: number[]): boolean {
  const at = a.findIndex((each, index) => each !== b[index]);
  return at !== -1 && (a[at] ?? 0) > (b[at] ?? 0);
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
