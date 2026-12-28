export const CHARACTER_IDS = ['ada', 'ren', 'sol', 'nils'] as const;

export type CharacterId = (typeof CHARACTER_IDS)[number];

export type Skill = 'treat' | 'fight' | 'slip' | 'hack';

export type CharacterDef = {
  name: string;
  city: string;
  skill: Skill;
  crisis: string;
  steps: readonly Skill[];
  /** The character is struck at the end of a turn when `turn % strikeEvery === strikeOffset`. */
  strikeEvery: number;
  strikeOffset: number;
};

export type MissionDef = {
  title: string;
  /** The turns a win is rated against, or `null` for one that is not rated. */
  target: number | null;
  characters: Record<CharacterId, CharacterDef>;
  maxHealth: number;
  /** Damage dealt by one strike, local or from the hunter. */
  strikeDamage: number;
  /** Multiplies all damage taken by an exposed character. */
  exposedMultiplier: number;
  focusPerTurn: number;
  /** Focus spent by each action other than Sync. */
  actionFocus: number;
  borrowTrace: number;
  quietTrace: number;
  syncTrace: number;
  syncFocus: number;
  hunterAt: number;
  lossAt: number;
};

export type CharacterState = {
  health: number;
  stepsCleared: number;
  /** A character who has `lent` is exposed until the turn ends. */
  activity: 'idle' | 'acted' | 'lent';
  covered: boolean;
};

/** A pair of characters, listed in `CHARACTER_IDS` order. */
export type Link = readonly [CharacterId, CharacterId];

export type Outcome =
  | { status: 'playing' }
  | { status: 'won' }
  | { status: 'lost'; reason: 'trace' }
  | { status: 'lost'; reason: 'captured'; captured: readonly CharacterId[] };

export type GameState = {
  mission: MissionDef;
  turn: number;
  focus: number;
  trace: number;
  characters: Record<CharacterId, CharacterState>;
  links: readonly Link[];
  mostRecentLender: CharacterId | null;
  hunterCity: CharacterId | null;
  syncUsed: boolean;
  syncedThisTurn: boolean;
  outcome: Outcome;
};
