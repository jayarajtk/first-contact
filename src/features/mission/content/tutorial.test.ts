import { describe, expect, it } from 'vitest';
import { FIRST_CONTACT } from '../rules/firstContact';
import type { MissionDef } from '../rules/types';
import { HINTS } from './copy';
import { TUTORIAL } from './tutorial';

const linesFor = (mission: MissionDef) =>
  [false, true].flatMap((tapping) =>
    TUTORIAL.flatMap(({ text, confirm }) => [
      text(mission, tapping),
      ...(confirm ? [confirm(mission)] : []),
    ]),
  );
const words = (text: string) => text.split(/\s+/).length;

describe('the tutorial wording', () => {
  const lines = linesFor(FIRST_CONTACT);

  it('is short enough to read at a glance', () => {
    for (const line of lines) expect(words(line), line).toBeLessThanOrEqual(25);
    const total = lines.reduce((sum, line) => sum + words(line), 0);
    expect(total / lines.length).toBeLessThanOrEqual(20);
  });

  it('never names a skill by its colour alone', () => {
    const skills = { orange: 'Fight', blue: 'Treat', purple: 'Slip', yellow: 'Hack' };
    for (const line of lines) {
      for (const [colour, skill] of Object.entries(skills)) {
        if (line.includes(colour)) expect(line).toContain(skill);
      }
    }
  });

  it('names nothing that a narrow window does not draw', () => {
    for (const line of lines) expect(line).not.toMatch(/beam|white lines/i);
  });

  it('takes its numbers from the mission', () => {
    const other = { ...FIRST_CONTACT };
    const numbers = ['strikeDamage', 'exposedMultiplier', 'focusPerTurn', 'actionFocus'] as const;
    const percents = ['borrowTrace', 'syncTrace', 'syncFocus', 'hunterAt', 'lossAt'] as const;
    for (const key of [...numbers, ...percents]) other[key] = 7000;
    // 49,000,000 is the exposed damage: one of these numbers times another.
    for (const line of linesFor(other)) {
      expect(line.match(/\d+/g) ?? [], line).toEqual(
        (line.match(/\d+/g) ?? []).map((each) => (each === '49000000' ? each : '7000')),
      );
    }
  });
});

it('keeps each hint to 15 words', () => {
  for (const hint of Object.values(HINTS)) expect(words(hint), hint).toBeLessThanOrEqual(15);
});
