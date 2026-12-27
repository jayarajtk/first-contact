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
    treat: 'Ada is half a world away, yet Nils feels her guide his shaking hands over the wound.',
  },
};

export const HINTS: Record<1 | 2, string> = {
  1: "No one can do this alone. When someone needs a skill they don't have, borrow it.",
  2: 'Lending leaves a character exposed. If they are struck this turn, damage doubles. Take cover to protect them.',
};

export function borrowLine(actor: CharacterId, skill: Skill): string {
  const line = BORROW_LINES[actor][skill];
  if (line === undefined) throw new Error(`No story sentence for ${actor} borrowing ${skill}.`);
  return line;
}

/** How a finished mission ended, or `null` while it is being played. */
export function outcomeLine({ outcome, mission }: GameState): string | null {
  switch (outcome.status) {
    case 'playing':
      return null;
    case 'won':
      return 'Mission won.';
    case 'lost': {
      if (outcome.reason === 'trace') {
        return `Mission lost: the trace reached ${String(mission.lossAt)}%.`;
      }
      const names = outcome.captured.map((id) => mission.characters[id].name);
      const verb = names.length === 1 ? 'was' : 'were';
      return `Mission lost: ${list(names)} ${verb} captured.`;
    }
  }
}

/** Joins "Ren takes 1 damage"-style clauses for everyone who is hurt, or `null` if nobody is. */
export function damageClauses(
  state: GameState,
  damage: Record<CharacterId, number>,
  verb: 'takes' | 'took',
): string | null {
  const clauses = CHARACTER_IDS.filter((id) => damage[id] > 0).map(
    (id) => `${state.mission.characters[id].name} ${verb} ${String(damage[id])} damage`,
  );
  return clauses.length === 0 ? null : list(clauses);
}

/** What ending a turn did, for players who cannot see the board change. */
export function describeTurn(before: GameState, after: GameState): string {
  const lost = after.outcome.status === 'lost';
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
    // A lost mission starts no new turn, and a trace loss ends it before anyone is struck.
    !lost && `Turn ${String(after.turn)}.`,
    damage !== null && `${damage}.`,
    damage === null && !lost && 'Nobody was hurt.',
    hunterChange(before, after),
    outcomeLine(after),
  ]
    .filter((sentence) => typeof sentence === 'string')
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
