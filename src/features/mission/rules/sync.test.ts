import { describe, expect, it } from 'vitest';
import { applyAction } from './applyAction';
import { createGame } from './createGame';
import { endTurn } from './endTurn';
import { FIRST_CONTACT } from './firstContact';
import { play, withCharacter } from './testHelpers';
import type { GameState, Link, MissionDef } from './types';

const CHAIN: readonly Link[] = [
  ['awa', 'kai'],
  ['kai', 'luz'],
  ['luz', 'emil'],
];

function linkedGame(mission: MissionDef = FIRST_CONTACT): GameState {
  return { ...createGame(mission), links: CHAIN };
}

function stepsCleared(state: GameState): number[] {
  const { awa, kai, luz, emil } = state.characters;
  return [awa, kai, luz, emil].map((character) => character.stepsCleared);
}

function sync(state: GameState): GameState {
  return play(state, { type: 'sync' });
}

describe('sync', () => {
  it('clears one step each, spends 3 Focus, adds 30 trace and sets both Sync flags', () => {
    let start: GameState = { ...linkedGame(), trace: 15, mostRecentLender: 'kai' };
    start = withCharacter(start, 'awa', { activity: 'acted' });
    start = withCharacter(start, 'kai', { activity: 'lent' });
    const g = sync(start);
    expect(stepsCleared(g)).toEqual([1, 1, 1, 1]);
    expect(g.focus).toBe(0);
    expect(g.trace).toBe(45);
    expect(g.syncUsed).toBe(true);
    expect(g.syncedThisTurn).toBe(true);
    expect(g.mostRecentLender).toBe('kai');
    expect(g.characters.awa.activity).toBe('acted');
    expect(g.characters.kai.activity).toBe('lent');
    expect(g.characters.luz.activity).toBe('idle');
    expect(g.outcome).toEqual({ status: 'playing' });
  });

  it('takes its Focus and trace costs from the mission', () => {
    const g = sync(linkedGame({ ...FIRST_CONTACT, syncFocus: 2, syncTrace: 40 }));
    expect(g.focus).toBe(1);
    expect(g.trace).toBe(40);
  });

  it('is remembered', () => {
    expect(sync(linkedGame()).moments).toEqual([{ type: 'sync' }]);
  });

  it('leaves clear characters as they are', () => {
    const g = sync(withCharacter(linkedGame(), 'awa', { stepsCleared: 3 }));
    expect(stepsCleared(g)).toEqual([3, 1, 1, 1]);
  });

  it('stops all damage that turn, local and hunter', () => {
    const start: GameState = { ...linkedGame(), trace: 60, mostRecentLender: 'kai' };
    const g = endTurn(sync(withCharacter(start, 'kai', { activity: 'lent' })));
    expect(g.hunterCity).toBe('kai');
    expect(g.characters.kai.health).toBe(3);
    expect(g.turn).toBe(2);
  });

  it('can win the mission', () => {
    let start = withCharacter(linkedGame(), 'awa', { stepsCleared: 3 });
    start = withCharacter(start, 'kai', { stepsCleared: 3 });
    start = withCharacter(start, 'luz', { stepsCleared: 2 });
    start = withCharacter(start, 'emil', { stepsCleared: 3 });
    expect(sync(start).outcome).toEqual({ status: 'won' });
  });

  it.each([70, 75])('wins from trace %i, though that takes it to the limit or past it', (trace) => {
    let start: GameState = { ...linkedGame(), trace };
    start = withCharacter(start, 'awa', { stepsCleared: 2 });
    start = withCharacter(start, 'kai', { stepsCleared: 3 });
    start = withCharacter(start, 'luz', { stepsCleared: 2 });
    start = withCharacter(start, 'emil', { stepsCleared: 3 });

    const g = sync(start);

    expect(g.trace).toBe(trace + 30);
    expect(g.outcome).toEqual({ status: 'won' });
    expect(endTurn(g)).toBe(g);
  });

  it('leaves the input state unchanged', () => {
    const state = linkedGame();
    const before = structuredClone(state);
    sync(state);
    expect(state).toEqual(before);
  });
});

describe('blocked sync', () => {
  function expectBlocked(state: GameState, reason: string): void {
    expect(applyAction(state, { type: 'sync' })).toEqual({ ok: false, reason });
  }

  const unusable = (): GameState => ({ ...linkedGame(), links: [], focus: 0 });

  it('reports a finished mission before anything else', () => {
    const g: GameState = { ...unusable(), syncUsed: true, outcome: { status: 'won' } };
    expectBlocked(g, 'The mission is over.');
  });

  it('can only be used once', () => {
    expectBlocked({ ...unusable(), syncUsed: true }, 'Sync can only be used once.');
  });

  it('needs all four linked', () => {
    expectBlocked(unusable(), 'Link all four characters first.');
  });

  it('is not satisfied by three links that leave someone out', () => {
    const triangle: readonly Link[] = [
      ['awa', 'kai'],
      ['awa', 'luz'],
      ['kai', 'luz'],
    ];
    expectBlocked({ ...linkedGame(), links: triangle }, 'Link all four characters first.');
  });

  it.each([2, 0])('needs all 3 Focus, not %i', (focus) => {
    expectBlocked({ ...linkedGame(), focus }, 'Sync needs all 3 Focus.');
  });

  it('names the Focus cost from the mission', () => {
    const g = { ...linkedGame({ ...FIRST_CONTACT, syncFocus: 2 }), focus: 1 };
    expectBlocked(g, 'Sync needs all 2 Focus.');
  });
});
