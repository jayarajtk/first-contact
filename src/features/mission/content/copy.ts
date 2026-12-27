import { skillName } from '../rules/applyAction';
import { captureCause } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState, type Skill } from '../rules/types';

/** One sentence for each possible borrow: the actor, then the skill they borrow. */
const BORROW_LINES: Record<CharacterId, Partial<Record<Skill, string>>> = {
  ada: {
    fight: "Ada's hands close into fists she never learned to make.",
    hack: "Nils taps a rhythm on a desk in Oslo, and Ada's fingers play it on the clinic keypad.",
  },
  ren: {
    slip: "Sol breathes out in the dark, and Ren slides sideways out of a stranger's grip.",
    treat: "Ada's thumbs press down through Ren's hands until the bleeding stops.",
  },
  sol: {
    hack: "Nils murmurs numbers in Oslo, and Sol's fingers punch them into the vault panel.",
    fight: "Ren's knuckles ache in Osaka as Sol's fist slams the jammed vault latch free.",
  },
  nils: {
    slip: 'Nils holds his breath the way Sol does and eases past the door before the lock bites.',
    treat: 'Ada is far off in Lagos, yet Nils feels her guide his shaking hands over the wound.',
  },
};

/** What a character's own crisis did when its strike captured them. */
const CRISIS_CAPTURES: Record<CharacterId, string> = {
  ada: 'The armed men in the clinic reached Ada.',
  ren: 'The ambush after the match caught Ren.',
  sol: 'Sol ran out of air in the vault.',
  nils: 'The locked-down building closed in on Nils.',
};

export const HINTS: Record<1 | 2, string> = {
  1: "No one can do this alone. When someone needs a skill they don't have, borrow it.",
  2: 'Lending leaves a character exposed. If they are struck this turn, damage doubles. Take cover to protect them.',
};

export const SYNC_LINE = 'Ada, Ren, Sol, and Nils breathe in at once, and eight hands move as one.';

/** The consequences listed in a borrow preview. */
export const PREVIEW = {
  win: 'This gets everyone out.',
  trace: (from: number, to: number) => `Trace ${String(from)}% to ${String(to)}%`,
  exposed: (name: string) => `${name} will be exposed: damage doubles this turn.`,
  traceLimit: (limit: number) =>
    `Trace will reach ${String(limit)}%. Go quiet or win before ending the turn.`,
  hunterGoes: (city: string) => `The hunter will go to ${city}.`,
  hunterStays: (city: string) => `The hunter will stay in ${city}.`,
  hunterLeaves: (city: string) => `The hunter will leave ${city}.`,
  endingNow: (hurt: string | null) => `If you end the turn now: ${hurt ?? 'nobody is hurt'}.`,
};

export function previewTitle(actor: string, skill: Skill, lender: string): string {
  return `${actor} borrows ${skillName(skill)} from ${lender}`;
}

export function linkDescription(first: string, second: string): string {
  return `${first} and ${second} are linked`;
}

/** Sync as heard: the story, who it moved on and what it cost in trace. */
export function describeSync(before: GameState, after: GameState): string {
  const advanced = CHARACTER_IDS.filter(
    (id) => after.characters[id].stepsCleared > before.characters[id].stepsCleared,
  ).map((id) => after.mission.characters[id].name);
  return `${SYNC_LINE} ${list(advanced)} advanced. Trace is now ${String(after.trace)}%.`;
}

export function borrowLine(actor: CharacterId, skill: Skill): string {
  const line = BORROW_LINES[actor][skill];
  if (line === undefined) throw new Error(`No story sentence for ${actor} borrowing ${skill}.`);
  return line;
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
  const cities = list(CHARACTER_IDS.map((id) => mission.characters[id].city));
  return {
    title: 'Everyone got out',
    verdict: [
      `Four people in ${cities} got each other out.`,
      'Each of them did something only another one knew how to do.',
      // Winning comes before the trace is checked, so a last move can outrun it.
      ...(trace >= mission.lossAt
        ? [`The trace hit ${String(trace)}%, but they were already out.`]
        : []),
      'None of them could have done it alone.',
    ],
    advice: null,
    healthLeft: `Health left: ${health.join(', ')}`,
  };
}

function captureEnding(game: GameState, captured: readonly CharacterId[]): Ending {
  const name = (id: CharacterId) => game.mission.characters[id].name;
  const causes = captured.map((id) => ({ id, ...captureCause(game, id) }));
  const verb = captured.length === 1 ? 'was' : 'were';

  const verdict = causes.map(({ id, local, hunter, exposed }) => {
    const sentences = [
      local ? CRISIS_CAPTURES[id] : `The hunter struck ${name(id)}.`,
      local && hunter && 'The hunter struck at the same moment.',
      exposed && `Lending had left ${name(id)} exposed, which doubled the damage.`,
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

/** One "Ada and Ren"-style line for each linked pair. */
export function linkPairs({ links, mission }: GameState): string[] {
  return links.map((pair) => list(pair.map((id) => mission.characters[id].name)));
}

/** Joins "Ren takes 1 damage"-style clauses for everyone who is hurt, or `null` if nobody is. */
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
 * What ending a turn did, for players who cannot see the board change. A turn that ends the
 * mission is left to the summary, which takes the focus.
 */
export function describeTurn(before: GameState, after: GameState): string {
  const lostHealth = (id: CharacterId): number =>
    before.characters[id].health - after.characters[id].health;
  const damage = damageClauses(
    after,
    {
      ada: lostHealth('ada'),
      ren: lostHealth('ren'),
      sol: lostHealth('sol'),
      nils: lostHealth('nils'),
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
