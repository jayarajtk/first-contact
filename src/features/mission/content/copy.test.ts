import { describe, expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { CRISES_OF } from '../rules/crises';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import {
  CHARACTER_IDS,
  type CharacterDef,
  type CharacterId,
  type GameState,
  type MissionDef,
  type Moment,
} from '../rules/types';
import { borrowLine, describeTurn, HINTS, retell, SYNC_LINE } from './copy';
import { CRISES } from './crises';

const ids = CHARACTER_IDS.flatMap((actor) => CRISES_OF[actor].map((crisis) => ({ actor, crisis })));
const skills = CHARACTER_IDS.map((id) => FIRST_CONTACT.characters[id].skill);

/** First Contact with one person's crisis, steps or telling changed. */
function missionWith(
  actor: CharacterId,
  changes: Partial<CharacterDef>,
  telling: MissionDef['telling'] = 0,
): MissionDef {
  const { characters } = FIRST_CONTACT;
  return {
    ...FIRST_CONTACT,
    telling,
    characters: { ...characters, [actor]: { ...characters[actor], ...changes } },
  };
}

describe('story sentences', () => {
  // A shuffled mission can ask anyone for any skill, in any of their crises.
  const lines = ids.flatMap(({ actor, crisis }) =>
    skills
      .filter((skill) => skill !== FIRST_CONTACT.characters[actor].skill)
      .flatMap((skill) =>
        ([0, 1] as const).map((telling) => ({
          actor,
          line: borrowLine(missionWith(actor, { crisis, steps: [skill] }, telling), actor, 0),
        })),
      ),
  );

  it('has two different short sentences for each borrow in each crisis', () => {
    expect(new Set(lines.map(({ line }) => line)).size).toBe(72);
    for (const { line } of lines) expect(line.length, line).toBeLessThanOrEqual(90);
  });

  it('names whoever borrows in every one', () => {
    for (const { actor, line } of lines) {
      expect(line).toContain(FIRST_CONTACT.characters[actor].name);
    }
  });

  it.each([0, 1] as const)('does not repeat one when a skill is borrowed twice', (telling) => {
    const mission = missionWith('ada', { steps: ['fight', 'hack', 'fight'] }, telling);
    expect(borrowLine(mission, 'ada', 0)).not.toBe(borrowLine(mission, 'ada', 2));
  });

  it('names all four in one short sentence for Sync', () => {
    expect(SYNC_LINE.length).toBeLessThanOrEqual(90);
    for (const id of CHARACTER_IDS) {
      expect(SYNC_LINE).toContain(FIRST_CONTACT.characters[id].name);
    }
  });

  it('uses the given line for Ada borrowing Fight', () => {
    expect(borrowLine(FIRST_CONTACT, 'ada', 0)).toBe(
      "Ada's hands close into fists she never learned to make.",
    );
  });

  it('uses no names or terms from the series', () => {
    const texts = Object.values(CRISES).flatMap(({ summary, capture }) => [summary, capture]);
    const said = lines.map(({ line }) => line);
    for (const text of [...texts, ...said, SYNC_LINE, ...Object.values(HINTS)]) {
      expect(text).not.toMatch(/sense ?8|sensate|cluster|visit/i);
    }
  });

  it('has none for a skill the character already has', () => {
    expect(() => borrowLine(FIRST_CONTACT, 'ada', 1)).toThrow('No story sentence');
  });
});

describe('retell', () => {
  const borrowed = (actor: CharacterId, step: number): Moment => ({ type: 'borrow', actor, step });
  const line = (actor: CharacterId, step: number) => borrowLine(FIRST_CONTACT, actor, step);
  const told = (...moments: Moment[]) => retell({ ...createGame(FIRST_CONTACT), moments });

  it('tells up to three moments in order', () => {
    expect(told()).toEqual([]);
    expect(told(borrowed('sol', 0), borrowed('ada', 0))).toEqual([line('sol', 0), line('ada', 0)]);
  });

  it('takes the first, one between and the last of many', () => {
    const many = [
      borrowed('sol', 0),
      borrowed('ada', 0),
      borrowed('ren', 1),
      borrowed('nils', 1),
      borrowed('sol', 2),
    ];
    expect(told(...many)).toEqual([line('sol', 0), line('ren', 1), line('sol', 2)]);
  });

  it('never leaves Sync out', () => {
    const sync: Moment = { type: 'sync' };
    const others = [borrowed('ada', 0), borrowed('ren', 1), borrowed('nils', 1)];
    expect(told(borrowed('sol', 0), sync, ...others)).toEqual([
      line('sol', 0),
      SYNC_LINE,
      line('nils', 1),
    ]);
    expect(told(borrowed('sol', 0), ...others, sync)).toContain(SYNC_LINE);
  });
});

describe('describeTurn', () => {
  const before = createGame(FIRST_CONTACT);
  const next: GameState = { ...before, turn: 2 };

  it('says when nobody was hurt', () => {
    expect(describeTurn(before, next)).toBe('Turn 2. Nobody was hurt.');
  });

  it('names one or several hurt characters', () => {
    const ren = withCharacter(next, 'ren', { health: 2 });
    expect(describeTurn(before, ren)).toBe('Turn 2. Ren took 1 damage.');
    expect(describeTurn(before, withCharacter(ren, 'nils', { health: 1 }))).toBe(
      'Turn 2. Ren took 1 damage and Nils took 2 damage.',
    );
  });

  it.each<[GameState['hunterCity'], GameState['hunterCity'], string]>([
    [null, 'sol', 'The hunter is in Lima.'],
    ['sol', 'ada', 'The hunter moved from Lima to Lagos.'],
    ['sol', null, 'The hunter left Lima.'],
  ])('reports the hunter going from %s to %s', (from, to, sentence) => {
    expect(describeTurn({ ...before, hunterCity: from }, { ...next, hunterCity: to })).toBe(
      `Turn 2. Nobody was hurt. ${sentence}`,
    );
  });

  it('does not repeat a hunter that stayed', () => {
    const hunted: GameState = { ...before, hunterCity: 'sol' };
    expect(describeTurn(hunted, { ...hunted, turn: 2 })).toBe('Turn 2. Nobody was hurt.');
  });
});
