import { describe, expect, it } from 'vitest';
import { CRISES_OF } from './crises';
import { FIRST_CONTACT } from './firstContact';
import { randomMission } from './randomMission';
import { turnsToWin } from './solveMission';
import { CHARACTER_IDS, type MissionDef } from './types';

/** A repeatable stand-in for `Math.random`. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const orders = ({ characters }: MissionDef) =>
  CHARACTER_IDS.map((id) => {
    const { steps, strikeEvery, strikeOffset } = characters[id];
    return `${steps.join()} ${String(strikeEvery)} ${String(strikeOffset)}`;
  }).join('; ');

describe('turnsToWin', () => {
  it('wins First Contact in the six turns of the worked example, or fewer', () => {
    expect(turnsToWin(FIRST_CONTACT)).toBeLessThanOrEqual(6);
  });

  it('finds no win where there is none', () => {
    expect(turnsToWin({ ...FIRST_CONTACT, focusPerTurn: 0 })).toBeNull();
    expect(turnsToWin({ ...FIRST_CONTACT, strikeDamage: 3, focusPerTurn: 1 })).toBeNull();
  });
});

describe('randomMission', () => {
  const missions = Array.from({ length: 16 }, (_, seed) =>
    randomMission(FIRST_CONTACT, seeded(seed + 1)),
  );

  it('changes the steps, strikes, crises, telling and target, and nothing else', () => {
    for (const mission of missions) {
      const same = { ...mission, target: null, telling: 0, characters: { ...mission.characters } };
      for (const id of CHARACTER_IDS) {
        const { crisis, steps, strikeEvery, strikeOffset } = FIRST_CONTACT.characters[id];
        same.characters[id] = { ...same.characters[id], crisis, steps, strikeEvery, strikeOffset };
      }
      expect(same).toEqual(FIRST_CONTACT);
    }
  });

  it('gives missions that differ, with as much to do as First Contact', () => {
    expect(new Set(missions.map(orders)).size).toBe(missions.length);
    for (const { characters } of missions) {
      const lengths = CHARACTER_IDS.map((id) => characters[id].steps.length);
      expect(lengths.sort()).toEqual([3, 3, 4, 4]);
    }
  });

  it('can always be won, in about the same time', () => {
    for (const mission of missions) {
      const turns = turnsToWin(mission);
      expect(mission.target).toBe(turns);
      expect(turns).toBeGreaterThanOrEqual(6);
      expect(turns).toBeLessThanOrEqual(8);
    }
  });

  it('never asks for the same skill twice running', () => {
    for (const { characters } of missions) {
      for (const id of CHARACTER_IDS) {
        const { steps } = characters[id];
        expect(steps.some((step, index) => step === steps[index + 1])).toBe(false);
      }
    }
  });

  it('never starts with three people waiting for the same skill', () => {
    for (const { characters } of missions) {
      const first = CHARACTER_IDS.map((id) => characters[id].steps[0]);
      for (const skill of first)
        expect(first.filter((each) => each === skill).length).toBeLessThan(3);
    }
  });

  it('never repeats the mission just played', () => {
    const [first] = missions;
    if (first === undefined) throw new Error('There is no mission.');
    // The same numbers would otherwise give the same mission.
    expect(orders(randomMission(first, seeded(1)))).not.toBe(orders(first));
  });

  it('gives everyone one of their own crises, and never the one they just had', () => {
    for (const [index, mission] of missions.entries()) {
      const next = randomMission(mission, seeded(index + 1));
      for (const id of CHARACTER_IDS) {
        expect(CRISES_OF[id]).toContain(next.characters[id].crisis);
        expect(next.characters[id].crisis).not.toBe(mission.characters[id].crisis);
      }
    }
  });

  it('gets round to every crisis and both ways of telling the story', () => {
    // Far apart, as the first number from a small seed is always close to 0.
    const many = Array.from({ length: 40 }, (_, index) =>
      randomMission(null, seeded((index + 1) * 9999991)),
    );
    for (const id of CHARACTER_IDS) {
      const seen = new Set(many.map(({ characters }) => characters[id].crisis));
      expect([...seen].sort()).toEqual([...CRISES_OF[id]].sort());
    }
    expect(new Set(many.map(({ telling }) => telling)).size).toBe(2);
  });

  it('falls back to First Contact when no try is good enough', () => {
    // The same numbers on every try, so every try is the mission just played.
    const stuck = randomMission(null, () => 0);
    const fallback = randomMission(stuck, () => 0);
    expect(orders(fallback)).toBe(orders(FIRST_CONTACT));
    // Even then the story is a new one.
    for (const id of CHARACTER_IDS) {
      expect(fallback.characters[id].crisis).not.toBe(stuck.characters[id].crisis);
    }
    // Still a mission to be rated, unlike the tutorial's.
    expect(fallback.target).toBe(turnsToWin(FIRST_CONTACT));
  });
});
