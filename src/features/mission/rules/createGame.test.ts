import { describe, expect, it } from 'vitest';
import { createGame, currentStep } from './createGame';
import { FIRST_CONTACT } from './firstContact';
import { CHARACTER_IDS, type CharacterId, type GameState } from './types';

function withStepsCleared(state: GameState, id: CharacterId, stepsCleared: number): GameState {
  return {
    ...state,
    characters: { ...state.characters, [id]: { ...state.characters[id], stepsCleared } },
  };
}

describe('createGame', () => {
  it('starts with full resources', () => {
    const g = createGame(FIRST_CONTACT);
    expect(g).toMatchObject({
      turn: 1,
      focus: 3,
      trace: 0,
      links: [],
      outcome: { status: 'playing' },
    });
    expect(CHARACTER_IDS.map((id) => g.characters[id].health)).toEqual([3, 3, 3, 3]);
  });

  it('starts with nobody acting, hunted or synced', () => {
    const g = createGame(FIRST_CONTACT);
    expect(g).toMatchObject({
      mission: FIRST_CONTACT,
      mostRecentLender: null,
      hunterCity: null,
      syncUsed: false,
      syncedThisTurn: false,
    });
    for (const id of CHARACTER_IDS) {
      expect(g.characters[id]).toMatchObject({
        stepsCleared: 0,
        activity: 'idle',
        covered: false,
      });
    }
  });

  it('takes starting health and Focus from the mission', () => {
    const g = createGame({ ...FIRST_CONTACT, maxHealth: 5, focusPerTurn: 2 });
    expect(g.focus).toBe(2);
    expect(CHARACTER_IDS.map((id) => g.characters[id].health)).toEqual([5, 5, 5, 5]);
  });
});

describe('currentStep', () => {
  it('is the first step of each character in a new game', () => {
    const g = createGame(FIRST_CONTACT);
    expect(CHARACTER_IDS.map((id) => currentStep(g, id))).toEqual([
      'fight',
      'fight',
      'hack',
      'hack',
    ]);
  });

  it('moves on as steps are cleared', () => {
    const g = withStepsCleared(createGame(FIRST_CONTACT), 'ren', 2);
    expect(currentStep(g, 'ren')).toBe('treat');
  });

  it('is null when every step is cleared', () => {
    const g = withStepsCleared(createGame(FIRST_CONTACT), 'ada', 3);
    expect(currentStep(g, 'ada')).toBeNull();
  });
});

describe('FIRST_CONTACT', () => {
  it('needs exactly two borrowed steps per character', () => {
    for (const id of CHARACTER_IDS) {
      const c = FIRST_CONTACT.characters[id];
      expect(c.steps.filter((s) => s !== c.skill)).toHaveLength(2);
    }
  });

  it.each([
    ['ada', [2, 4, 6, 8, 10, 12]],
    ['ren', [1, 3, 5, 7, 9, 11]],
    ['sol', [3, 6, 9, 12]],
    ['nils', [4, 8, 12]],
  ] as const)('strikes %s on the turns in the spec', (id, expected) => {
    const { strikeEvery, strikeOffset } = FIRST_CONTACT.characters[id];
    const turns = Array.from({ length: 12 }, (_, i) => i + 1);
    expect(turns.filter((turn) => turn % strikeEvery === strikeOffset)).toEqual(expected);
  });
});
