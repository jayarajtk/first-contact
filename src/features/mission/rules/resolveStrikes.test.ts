import { describe, expect, it } from 'vitest';
import { createGame } from './createGame';
import { FIRST_CONTACT } from './firstContact';
import { resolveStrikes } from './resolveStrikes';
import { withCharacter } from './testHelpers';

describe('resolveStrikes', () => {
  const state = withCharacter(createGame(FIRST_CONTACT), 'ren', { health: 1 });

  it('takes no more health than a character has and captures at zero', () => {
    const result = resolveStrikes(state, { ada: 1, ren: 2, sol: 0, nils: 0 });

    expect(result.taken).toEqual({ ada: 1, ren: 1, sol: 0, nils: 0 });
    expect(result.characters.ren.health).toBe(0);
    expect(result.characters.ada.health).toBe(2);
    expect(result.captured).toEqual(['ren']);
  });

  it('captures nobody who keeps some health', () => {
    expect(resolveStrikes(state, { ada: 2, ren: 0, sol: 0, nils: 0 }).captured).toEqual([]);
  });
});
