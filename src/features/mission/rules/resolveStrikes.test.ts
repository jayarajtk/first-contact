import { describe, expect, it } from 'vitest';
import { createGame } from './createGame';
import { FIRST_CONTACT } from './firstContact';
import { resolveStrikes } from './resolveStrikes';
import { withCharacter } from './testHelpers';

describe('resolveStrikes', () => {
  const state = withCharacter(createGame(FIRST_CONTACT), 'kai', { health: 1 });

  it('takes no more health than a character has and captures at zero', () => {
    const result = resolveStrikes(state, { awa: 1, kai: 2, luz: 0, emil: 0 });

    expect(result.taken).toEqual({ awa: 1, kai: 1, luz: 0, emil: 0 });
    expect(result.characters.kai.health).toBe(0);
    expect(result.characters.awa.health).toBe(2);
    expect(result.captured).toEqual(['kai']);
  });

  it('captures nobody who keeps some health', () => {
    expect(resolveStrikes(state, { awa: 2, kai: 0, luz: 0, emil: 0 }).captured).toEqual([]);
  });
});
