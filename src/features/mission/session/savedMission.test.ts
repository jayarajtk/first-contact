import { afterEach, describe, expect, it, vi } from 'vitest';
import { TUTORIAL } from '../content/tutorial';
import { FIRST_CONTACT } from '../rules/firstContact';
import { randomMission } from '../rules/randomMission';
import { suggestMove } from '../rules/solveMission';
import type { MissionDef } from '../rules/types';
import { forgetMission, readMission, saveMission, type Move } from './savedMission';
import { createSession, sessionReducer, type SessionState } from './sessionReducer';

const KEY = 'first-contact.mission';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

/** Plays some suggested moves. */
function played(mission: MissionDef, count: number): { session: SessionState; moves: Move[] } {
  let session = createSession(mission);
  const moves: Move[] = [];
  while (moves.length < count) {
    const next = suggestMove(session.game);
    if (next === null) break;
    const move: Move = next === 'endTurn' ? { type: 'endTurn' } : { type: 'play', action: next };
    moves.push(move);
    session = sessionReducer(session, move);
  }
  return { session, moves };
}
const save = (moves: readonly Move[], mission: MissionDef = FIRST_CONTACT) => {
  saveMission({ mission, moves, lesson: null, best: 0 });
};
const cover: Move = { type: 'play', action: { type: 'cover', target: 'kai' } };

describe('a saved mission', () => {
  it('comes back exactly as it was at every point, with what can be undone', () => {
    const mission = randomMission(null);
    const { moves: all } = played(mission, 14);
    for (let count = 0; count <= all.length; count += 1) {
      const moves = all.slice(0, count);
      const session = moves.reduce(sessionReducer, createSession(mission));
      saveMission({ mission, moves, lesson: null, best: 2 });
      expect(readMission()).toEqual({ mission, moves, session, lesson: null, best: 2 });
    }
  });

  it('is gone once forgotten or finished', () => {
    expect(readMission()).toBeNull();
    save([cover]);
    forgetMission();
    expect(readMission()).toBeNull();

    const { session, moves } = played(FIRST_CONTACT, 60);
    expect(session.game.outcome.status).toBe('won');
    save(moves);
    expect(readMission()).toBeNull();
  });

  it('comes back at the same tutorial card, unless the moves do not fit it', () => {
    const moves = TUTORIAL.slice(0, 12).flatMap(({ expects }) =>
      expects?.type === 'play' || expects?.type === 'endTurn' ? [expects] : [],
    );
    expect(moves.length).toBeGreaterThan(0);
    saveMission({ mission: FIRST_CONTACT, moves, lesson: 12, best: 0 });
    expect(readMission()?.lesson).toBe(12);
    saveMission({ mission: FIRST_CONTACT, moves: [], lesson: 12, best: 0 });
    expect(readMission()).toMatchObject({ lesson: null });
  });

  it('is ignored when the rules refuse one of its moves', () => {
    save([cover, cover]);
    expect(readMission()).toBeNull();
  });

  const good = { version: 1, mission: FIRST_CONTACT, moves: [cover], lesson: null, best: 0 };
  const { awa } = FIRST_CONTACT.characters;
  const withAwa = (changes: object) => ({
    ...good,
    mission: {
      ...FIRST_CONTACT,
      characters: { ...FIRST_CONTACT.characters, awa: { ...awa, ...changes } },
    },
  });
  it.each([
    ['another version', { ...good, version: 0 }],
    ['no mission', { ...good, mission: null }],
    ['no characters', { ...good, mission: {} }],
    ['a strange target', { ...good, mission: { ...FIRST_CONTACT, target: 'soon' } }],
    ["someone else's crisis", withAwa({ crisis: 'vault' })],
    ['a crisis that is not one', withAwa({ crisis: 'constructor' })],
    ['an unknown skill', withAwa({ steps: ['fly'] })],
    ['no steps', withAwa({ steps: [] })],
    ['a strike every 0 turns', withAwa({ strikeEvery: 0 })],
    ['moves that are not a list', { ...good, moves: 'all' }],
    ['a move that is not one', { ...good, moves: [null] }],
    ['a move by nobody', { ...good, moves: [{ type: 'play', action: { type: 'use' } }] }],
    ['a list', []],
  ])('is ignored with %s', (_, stored) => {
    localStorage.setItem(KEY, JSON.stringify(good));
    expect(readMission()).not.toBeNull();
    localStorage.setItem(KEY, JSON.stringify(stored));
    expect(readMission()).toBeNull();
  });

  it('is ignored when it is not even JSON', () => {
    localStorage.setItem(KEY, '{"version":1,');
    expect(readMission()).toBeNull();
  });

  it('cannot change the rules', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...good, mission: { ...FIRST_CONTACT, focusPerTurn: 99, maxHealth: 99 } }),
    );
    expect(readMission()?.session.game).toMatchObject({ focus: FIRST_CONTACT.focusPerTurn - 1 });
  });

  it('does not stop the game where the browser stores nothing', () => {
    const refuse = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(refuse);
    }
    save([]);
    forgetMission();
    expect(readMission()).toBeNull();
  });
});
