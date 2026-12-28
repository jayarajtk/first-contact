import { describe, expect, it } from 'vitest';
import { createGame } from './createGame';
import { FIRST_CONTACT } from './firstContact';
import { riskTo } from './forecast';
import { withCharacter } from './testHelpers';

const start = createGame(FIRST_CONTACT);

describe('riskTo', () => {
  it('rises as a strike comes closer', () => {
    expect(riskTo(start, 'emil')).toBe('calm');
    expect(riskTo(start, 'awa')).toBe('wary');
    expect(riskTo(start, 'kai')).toBe('now');
  });

  it('is critical when the strike would capture them, counting exposure', () => {
    expect(riskTo(withCharacter(start, 'kai', { health: 1 }), 'kai')).toBe('critical');
    const lent = withCharacter(start, 'kai', { health: 2, activity: 'lent' });
    expect(riskTo(lent, 'kai')).toBe('critical');
  });

  it('is calm in cover, after a Sync and once they are clear', () => {
    expect(riskTo(withCharacter(start, 'kai', { covered: true, health: 1 }), 'kai')).toBe('calm');
    expect(riskTo({ ...start, syncedThisTurn: true }, 'kai')).toBe('calm');
    expect(riskTo(withCharacter(start, 'kai', { stepsCleared: 4 }), 'kai')).toBe('calm');
  });

  it('counts the hunter', () => {
    const hunted = { ...start, trace: 60, mostRecentLender: 'emil' as const };
    expect(riskTo(hunted, 'emil')).toBe('now');
  });
});
