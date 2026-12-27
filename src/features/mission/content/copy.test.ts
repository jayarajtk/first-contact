import { describe, expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import { CHARACTER_IDS, type GameState } from '../rules/types';
import { borrowLine, describeTurn, HINTS, SYNC_LINE } from './copy';

const borrows = CHARACTER_IDS.flatMap((actor) => {
  const { skill, steps } = FIRST_CONTACT.characters[actor];
  return [...new Set(steps)].filter((step) => step !== skill).map((step) => ({ actor, step }));
});

describe('story sentences', () => {
  const lines = borrows.map(({ actor, step }) => borrowLine(actor, step));

  it('has a different short sentence for each of the eight borrows', () => {
    expect(new Set(lines).size).toBe(8);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(90);
  });

  it('names all four in one short sentence for Sync', () => {
    expect(SYNC_LINE.length).toBeLessThanOrEqual(90);
    for (const id of CHARACTER_IDS) {
      expect(SYNC_LINE).toContain(FIRST_CONTACT.characters[id].name);
    }
  });

  it('uses the given line for Ada borrowing Fight', () => {
    expect(borrowLine('ada', 'fight')).toBe(
      "Ada's hands close into fists she never learned to make.",
    );
  });

  it('uses no names or terms from the series', () => {
    for (const text of [...lines, SYNC_LINE, ...Object.values(HINTS)]) {
      expect(text).not.toMatch(/sense ?8|sensate|cluster|visit/i);
    }
  });

  it('has none for a skill the character already has', () => {
    expect(() => borrowLine('ada', 'treat')).toThrow('No story sentence');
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

  it('gives the result instead of a turn number when the mission is lost', () => {
    const captured = withCharacter(
      { ...before, outcome: { status: 'lost', reason: 'captured', captured: ['ren'] } },
      'ren',
      { health: 0 },
    );
    expect(describeTurn(before, captured)).toBe(
      'Ren took 3 damage. Mission lost: Ren was captured.',
    );
    expect(describeTurn(before, { ...before, outcome: { status: 'lost', reason: 'trace' } })).toBe(
      'Mission lost: the trace reached 100%.',
    );
  });
});
