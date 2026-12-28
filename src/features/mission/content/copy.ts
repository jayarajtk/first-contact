import { starsFor, turnsToNextStar, type Stars } from '../rules/stars';
import { skillName, type PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { canQuietBelowLimit, captureCause, forecast } from '../rules/forecast';
import { resolveStrikes } from '../rules/resolveStrikes';
import {
  CHARACTER_IDS,
  type CharacterId,
  type GameState,
  type MissionDef,
  type Moment,
  type Skill,
} from '../rules/types';
import type { Suggestion } from '../rules/solveMission';
import { CRISES } from './crises';

export const HINTS: Record<1 | 2, string> = {
  1: "Need a skill you don't have? Borrow it from the person wearing its colour.",
  2: 'Lenders take double damage this turn. Cover them if a strike is due now.',
};

/** The paragraphs before turn 1. How to borrow is left to the first hint. */
export function briefing({ lossAt }: MissionDef): string[] {
  return [
    'Four strangers wake with the same headache and start hearing each other. ' +
      'Tonight a private security group, Meridian, comes for them.',
    'Get all four out.',
    `You lose if anyone's health reaches 0, or if a turn ends with the trace at ${String(lossAt)}%.`,
  ];
}

/** What an action does, whether or not it is available. */
export const EFFECTS = {
  cover: 'No damage this turn',
  quiet: ({ quietTrace }: MissionDef) => `Trace -${String(quietTrace)}%`,
  sync: ({ syncTrace }: MissionDef) => `Everyone advances, no damage, trace +${String(syncTrace)}%`,
};

export function traceMarks({ hunterAt, lossAt }: MissionDef): string {
  return `${String(hunterAt)}% hunter, ${String(lossAt)}% mission lost`;
}

/** The Sync status once the links are made but this turn's Focus is partly spent. */
export function syncNeedsFocus(focus: number): string {
  return `all four are linked, but it needs ${String(focus)} Focus`;
}

/** The labels on a character's strikes. Words change with the state, never colour alone. */
export const STRIKES = {
  over: 'Crisis over',
  now: 'Strike this turn',
  blocked: 'Strike blocked',
  later: (turns: number) => `Strike in ${String(turns)} ${turns === 1 ? 'turn' : 'turns'}`,
  hunter: 'Hunter strike',
  hunterBlocked: 'Hunter blocked',
};

/** The same timing on the picture, where the danger itself says what it is about. */
export const BADGES = {
  now: 'Now',
  blocked: 'Blocked',
  later: (turns: number) => `In ${String(turns)}`,
  /** After `now`, where there is room. The forecast says it at every size. */
  critical: ': could be caught',
  unhurt: 'Unhurt',
  free: 'Clear',
};

/** Shown over the board after a turn that hurt nobody. */
export const ALL_SAFE = 'Everyone is safe';

/** How a mission ended for one person, on their picture. */
export const FATES = { safe: 'Safe', captured: 'Captured', found: 'Found' };

export const SYNC_LINE = 'Awa, Kai, Luz, and Emil breathe in at once, and eight hands move as one.';

/** The consequences listed in a borrow preview. */
export const PREVIEW = {
  win: 'This gets everyone out.',
  trace: (from: number, to: number) => `Trace ${String(from)}% to ${String(to)}%`,
  exposed: (name: string) => `${name} will be exposed: damage doubles this turn.`,
  traceLimit: (limit: number, canQuiet: boolean) =>
    `Trace will reach ${String(limit)}%. ` +
    (canQuiet
      ? 'Go quiet or win before ending the turn.'
      : 'Ending the turn after this loses the mission.'),
  hunterGoes: (city: string) => `The hunter will go to ${city}.`,
  hunterStays: (city: string) => `The hunter will stay in ${city}.`,
  hunterLeaves: (city: string) => `The hunter will leave ${city}.`,
  // Not "now", which is what the line beside End turn says about the turn without this borrow.
  endingAfter: (hurt: string | null) => `If you then end the turn: ${hurt ?? 'nobody is hurt'}.`,
};

/** Where the hunter goes between two states, the second being before its end of turn. */
export function hunterForecast(from: CharacterId | null, state: GameState): string | null {
  const { characters } = state.mission;
  const { hunterCity: to } = forecast(state);
  if (to !== null) {
    const move = from === to ? PREVIEW.hunterStays : PREVIEW.hunterGoes;
    return move(characters[to].city);
  }
  return from === null ? null : PREVIEW.hunterLeaves(characters[from].city);
}

/** What ending the turn now would do, and whether that would lose the mission. */
export function describeForecast(game: GameState): {
  text: string;
  loses: boolean;
  /** Who would lose health. */
  hurt: CharacterId[];
} {
  const { traceLoss, damage } = forecast(game);
  if (traceLoss) return { text: traceWarning(game), loses: true, hurt: [] };

  const { taken, captured } = resolveStrikes(game, damage);
  const hurt = damageClauses(game, taken, 'takes', captured) ?? 'nobody is hurt';
  const loses = captured.length > 0;
  const sentences = [
    `If you end the turn now: ${hurt}.`,
    loses ? 'That loses the mission.' : null,
    hunterForecast(game.hunterCity, game),
  ];
  return {
    text: sentences.filter((sentence) => sentence !== null).join(' '),
    loses,
    hurt: CHARACTER_IDS.filter((id) => taken[id] > 0),
  };
}

/** The trace only passes the limit during a turn, so undoing is always a way back. */
function traceWarning(game: GameState): string {
  const limit = String(game.mission.lossAt);
  const advice = canQuietBelowLimit(game)
    ? `Undo, or go quiet to get below ${limit}%.`
    : `Undo to get back below ${limit}%.`;
  return `Trace is at ${String(game.trace)}%: ending the turn loses the mission. ${advice}`;
}

export function previewTitle(actor: string, skill: Skill, lender: string): string {
  return `${actor} borrows ${skillName(skill)} from ${lender}`;
}

export function linkDescription(first: string, second: string): string {
  return `${first} and ${second} are linked`;
}

/** The story sentence for a borrow or Sync, or `null` for any other move. */
export function storyFor(before: GameState, action: PlayerAction): string | null {
  if (action.type === 'sync') return SYNC_LINE;
  if (action.type !== 'borrow') return null;
  if (currentStep(before, action.actor) === null) return null;
  return borrowLine(before.mission, action.actor, before.characters[action.actor].stepsCleared);
}

/**
 * A move as heard. The summary says how a mission ended, so a winning move is only its story.
 */
export function describeMove(before: GameState, action: PlayerAction, after: GameState): string {
  const newlyLosing =
    after.outcome.status === 'playing' && forecast(after).traceLoss && !forecast(before).traceLoss;
  const warning = newlyLosing ? traceWarning(after) : null;
  // The warning gives the trace, so Sync need not say it as well.
  const trace = action.type === 'sync' && !newlyLosing ? traceNow(after) : null;
  return [moveResult(before, action, after), trace, warning]
    .filter((text) => text !== null)
    .join(' ');
}

/** A move for a player who has not made one for a while. */
export function describeSuggestion({ characters }: MissionDef, move: Suggestion): string {
  const advice = () => {
    if (move === 'endTurn') return 'end the turn';
    switch (move.type) {
      case 'use':
        return `have ${characters[move.actor].name} use ${skillName(characters[move.actor].skill)}`;
      case 'borrow': {
        const { name, skill } = characters[move.lender];
        return `have ${characters[move.actor].name} borrow ${skillName(skill)} from ${name}`;
      }
      case 'cover':
        return `have ${characters[move.target].name} take cover`;
      case 'quiet':
        return 'go quiet';
      case 'sync':
        return 'Sync';
    }
  };
  return `Suggestion: ${advice()}.`;
}

function moveResult(before: GameState, action: PlayerAction, after: GameState): string {
  const { characters } = after.mission;
  switch (action.type) {
    case 'use': {
      if (after.outcome.status !== 'playing') return '';
      const { name, skill } = characters[action.actor];
      const next = currentStep(after, action.actor);
      const used = `${name} used ${skillName(skill)}`;
      return next === null ? `${used} and is clear.` : `${used}. Next is ${skillName(next)}.`;
    }
    case 'borrow':
      return storyFor(before, action) ?? '';
    case 'cover':
      return `${characters[action.target].name} is in cover.`;
    case 'quiet':
      return traceNow(after);
    case 'sync':
      return describeSync(before, after);
  }
}

function traceNow({ trace }: GameState): string {
  return `Trace is now ${String(trace)}%.`;
}

export function describeUndo({ focus, trace }: GameState): string {
  return `Move undone. Focus ${String(focus)}, trace ${String(trace)}%.`;
}

/** Sync as heard: the story and who it moved on. */
function describeSync(before: GameState, after: GameState): string {
  const advanced = CHARACTER_IDS.filter(
    (id) => after.characters[id].stepsCleared > before.characters[id].stepsCleared,
  ).map((id) => after.mission.characters[id].name);
  return `${SYNC_LINE} ${list(advanced)} advanced.`;
}

/**
 * The story sentence for clearing a step with a borrowed skill. Nobody needs a skill more than
 * twice in a mission, and the second time gives the other sentence.
 */
export function borrowLine(mission: MissionDef, actor: CharacterId, step: number): string {
  const { crisis, steps } = mission.characters[actor];
  const skill = steps[step];
  const lines = skill === undefined ? undefined : CRISES[crisis].lines[skill];
  if (lines === undefined) {
    throw new Error(`No story sentence for ${actor} borrowing ${String(skill)}.`);
  }
  const before = steps.slice(0, step).filter((each) => each === skill).length;
  return (before + mission.telling) % 2 === 0 ? lines[0] : lines[1];
}

/** How they did it, in up to three story sentences: the first, one between and the last. */
export function retell({ mission, moments }: GameState): string[] {
  const between = moments.slice(1, -1);
  const middle =
    between.find(({ type }) => type === 'sync') ?? between[Math.floor((between.length - 1) / 2)];
  // An empty mission has none of these, and one with a single moment has only the first.
  const told = [moments[0], middle, moments.length > 1 ? moments.at(-1) : undefined];
  return told.filter((moment) => moment !== undefined).map((moment) => lineOf(mission, moment));
}

function lineOf(mission: MissionDef, moment: Moment): string {
  return moment.type === 'sync' ? SYNC_LINE : borrowLine(mission, moment.actor, moment.step);
}

/** What the summary says about a finished mission. */
export type Ending = {
  title: string;
  /** What decided the result. */
  verdict: string[];
  /** One thing to try next time, after a loss. */
  advice: string | null;
  healthLeft: string | null;
};

/** How a win compares with the mission's target. */
export type Rating = { stars: Stars; result: string; next: string };

const NEXT_STARS: Record<Exclude<Stars, 3>, string> = { 1: 'two', 2: 'three' };

/** The rating of a win, or `null` for a loss or a mission without a target. */
export function describeRating({ mission: { target }, outcome, turn }: GameState): Rating | null {
  if (outcome.status !== 'won' || target === null) return null;
  const stars = starsFor(turn, target);
  return {
    stars,
    result: `${turnCount(turn)}, target ${String(target)}`,
    next:
      stars === 3
        ? `You ${turn < target ? 'beat' : 'met'} the target.`
        : `Finish ${turnCount(turnsToNextStar(turn, target))} sooner for ${NEXT_STARS[stars]} stars.`,
  };
}

function turnCount(turns: number): string {
  return `${String(turns)} ${turns === 1 ? 'turn' : 'turns'}`;
}

export function describeTotal(total: number, gained: number): string {
  const added = gained > 0 ? ` (${String(gained)} new)` : '';
  return `Total stars: ${String(total)}${added}`;
}

/** How a finished mission ended, or `null` while it is being played. */
export function describeEnding(game: GameState): Ending | null {
  const { outcome, mission } = game;
  switch (outcome.status) {
    case 'playing':
      return null;
    case 'won':
      return winEnding(game);
    case 'lost':
      if (outcome.reason === 'captured') return captureEnding(game, outcome.captured);
      return {
        title: 'The hunter found all of you',
        verdict: [`Trace reached ${String(mission.lossAt)}%.`],
        // True whether or not there was Focus left to go quiet with.
        advice:
          `Next time, keep the trace under ${String(mission.lossAt)}% when you end a turn. ` +
          `Sync adds ${String(mission.syncTrace)}%, so make room for it first.`,
        healthLeft: null,
      };
  }
}

function winEnding({ trace, mission, characters }: GameState): Ending {
  const health = CHARACTER_IDS.map(
    (id) => `${mission.characters[id].name} ${String(characters[id].health)}`,
  );
  return {
    title: 'Everyone got out',
    // Winning comes before the trace is checked, so a last move can outrun it.
    verdict:
      trace >= mission.lossAt
        ? [`The trace hit ${String(trace)}%, but they were already out.`]
        : [],
    advice: null,
    healthLeft: `Health left: ${health.join(', ')}`,
  };
}

function captureEnding(game: GameState, captured: readonly CharacterId[]): Ending {
  const name = (id: CharacterId) => game.mission.characters[id].name;
  const causes = captured.map((id) => ({ id, ...captureCause(game, id) }));
  const verb = captured.length === 1 ? 'was' : 'were';

  const verdict = causes.map(({ id, local, hunter, exposed, damage }) => {
    const sentences = [
      local ? CRISES[game.mission.characters[id].crisis].capture : `The hunter struck ${name(id)}.`,
      local && hunter && 'The hunter struck at the same moment.',
      exposed && `Lending had left ${name(id)} exposed, which doubled the damage.`,
      `That did ${String(damage)} damage and took the last of ${name(id)}'s health.`,
    ];
    return sentences.filter((sentence) => typeof sentence === 'string').join(' ');
  });

  // The advice must save everyone captured, so the narrower kinds need all of them to fit.
  let advice =
    'Next time, take cover for anyone about to be struck, by their crisis or the hunter.';
  if (causes.every(({ exposed }) => exposed)) {
    advice = 'Next time, take cover for a lender who is about to be struck.';
  } else if (causes.every(({ local, hunter }) => hunter && !local)) {
    const hunterAt = String(game.mission.hunterAt);
    advice = `Next time, go quiet: below ${hunterAt}% trace the hunter leaves.`;
  }

  return {
    title: `${list(captured.map(name))} ${verb} captured`,
    verdict,
    advice,
    healthLeft: null,
  };
}

/** One "Awa and Kai"-style line for each linked pair. */
export function linkPairs({ links, mission }: GameState): string[] {
  return links.map((pair) => list(pair.map((id) => mission.characters[id].name)));
}

/** Joins "Kai takes 1 damage"-style clauses for everyone who is hurt, or `null` if nobody is. */
export function damageClauses(
  state: GameState,
  damage: Record<CharacterId, number>,
  verb: 'takes' | 'took',
  captured: readonly CharacterId[] = [],
): string | null {
  const clauses = CHARACTER_IDS.filter((id) => damage[id] > 0).map((id) => {
    const clause = `${state.mission.characters[id].name} ${verb} ${String(damage[id])} damage`;
    return captured.includes(id) ? `${clause} and is captured` : clause;
  });
  return clauses.length === 0 ? null : list(clauses);
}

/**
 * What ending a turn did, shown above the scenes and announced. A turn that ends the mission is
 * left to the summary, which takes the focus.
 */
export function describeTurn(before: GameState, after: GameState): string {
  const lostHealth = (id: CharacterId): number =>
    before.characters[id].health - after.characters[id].health;
  const damage = damageClauses(
    after,
    {
      awa: lostHealth('awa'),
      kai: lostHealth('kai'),
      luz: lostHealth('luz'),
      emil: lostHealth('emil'),
    },
    'took',
  );

  return [
    `Turn ${String(after.turn)}.`,
    damage === null ? 'Nobody was hurt.' : `${damage}.`,
    hunterChange(before, after),
  ]
    .filter((sentence) => sentence !== null)
    .join(' ');
}

function hunterChange(before: GameState, after: GameState): string | null {
  const from = before.hunterCity;
  const to = after.hunterCity;
  if (from === to) return null;
  const city = (id: CharacterId) => before.mission.characters[id].city;
  if (from === null) return to === null ? null : `The hunter is in ${city(to)}.`;
  if (to === null) return `The hunter left ${city(from)}.`;
  return `The hunter moved from ${city(from)} to ${city(to)}.`;
}

function list(items: string[]): string {
  return new Intl.ListFormat('en').format(items);
}
