import { describe, expect, it } from 'vitest';
import type { PlayerAction } from './applyAction';
import { createGame } from './createGame';
import { endTurn } from './endTurn';
import { FIRST_CONTACT } from './firstContact';
import { captureCause, forecast, turnsUntilStrike } from './forecast';
import { play, withCharacter } from './testHelpers';
import type { CharacterId, GameState, MissionDef } from './types';

function newGame(mission: MissionDef = FIRST_CONTACT): GameState {
  return createGame(mission);
}

const awaBorrowsKai: PlayerAction = { type: 'borrow', actor: 'awa', lender: 'kai' };
const luzBorrowsEmil: PlayerAction = { type: 'borrow', actor: 'luz', lender: 'emil' };
const kaiCovers: PlayerAction = { type: 'cover', target: 'kai' };
const quiet: PlayerAction = { type: 'quiet' };

describe('local strikes', () => {
  it('strikes the scheduled character and starts the next turn', () => {
    const g = endTurn(newGame());
    expect(g.characters.kai.health).toBe(2);
    expect(g.characters.awa.health).toBe(3);
    expect(g.characters.luz.health).toBe(3);
    expect(g.characters.emil.health).toBe(3);
    expect(g.turn).toBe(2);
    expect(g.focus).toBe(3);
    expect(g.outcome).toEqual({ status: 'playing' });
  });

  it('doubles damage to an exposed character', () => {
    const g = play(newGame(), awaBorrowsKai);
    expect(forecast(g).damage.kai).toBe(2);
    expect(endTurn(g).characters.kai.health).toBe(1);
  });

  it('deals no damage to a covered character, even when exposed', () => {
    const g = play(newGame(), awaBorrowsKai, kaiCovers);
    expect(forecast(g).damage.kai).toBe(0);
    expect(endTurn(g).characters.kai.health).toBe(3);
  });

  it('spares clear characters', () => {
    const g = withCharacter(newGame(), 'kai', { stepsCleared: 4 });
    expect(endTurn(g).characters.kai.health).toBe(3);
  });

  it('deals no damage on a turn with Sync', () => {
    const g: GameState = { ...play(newGame(), awaBorrowsKai), syncedThisTurn: true };
    expect(forecast(g).damage).toEqual({ awa: 0, kai: 0, luz: 0, emil: 0 });
    expect(endTurn(g).characters.kai.health).toBe(3);
  });

  it('reads the strike damage and exposed multiplier from the mission', () => {
    const mission: MissionDef = { ...FIRST_CONTACT, strikeDamage: 2, exposedMultiplier: 3 };
    expect(forecast(newGame(mission)).damage.kai).toBe(2);
    expect(forecast(play(newGame(mission), awaBorrowsKai)).damage.kai).toBe(6);
  });
});

describe('turnsUntilStrike', () => {
  it('counts the turns until the next local strike', () => {
    const g = newGame();
    expect(turnsUntilStrike(g, 'kai')).toBe(0);
    expect(turnsUntilStrike(g, 'awa')).toBe(1);
    expect(turnsUntilStrike(g, 'luz')).toBe(2);
    expect(turnsUntilStrike(g, 'emil')).toBe(3);
    expect(turnsUntilStrike({ ...g, turn: 4 }, 'luz')).toBe(2);
  });

  it('is null for a clear character', () => {
    const g = withCharacter(newGame(), 'kai', { stepsCleared: 4 });
    expect(turnsUntilStrike(g, 'kai')).toBeNull();
  });
});

describe('the hunter', () => {
  const lastLentByEmil = (trace: number): GameState => ({
    ...newGame(),
    trace,
    mostRecentLender: 'emil',
  });

  it('stays away below the threshold', () => {
    const g = lastLentByEmil(45);
    expect(forecast(g).hunterCity).toBeNull();
    expect(endTurn(g)).toMatchObject({ hunterCity: null });
    expect(endTurn(g).characters.emil.health).toBe(3);
  });

  it('strikes the most recent lender from the threshold up', () => {
    const g = lastLentByEmil(50);
    expect(forecast(g).hunterCity).toBe('emil');
    expect(endTurn(g).hunterCity).toBe('emil');
    expect(endTurn(g).characters.emil.health).toBe(2);
  });

  it('does not come while nobody has lent', () => {
    const g: GameState = { ...newGame(), trace: 60 };
    expect(forecast(g).hunterCity).toBeNull();
    expect(endTurn(g).hunterCity).toBeNull();
  });

  it('follows a new lender', () => {
    const hunting = endTurn(lastLentByEmil(50));
    const g = endTurn(
      play(hunting, { type: 'borrow', actor: 'luz', lender: 'emil' }, awaBorrowsKai),
    );
    expect(g.hunterCity).toBe('kai');
  });

  it('leaves when trace drops below the threshold', () => {
    const hunting = endTurn(lastLentByEmil(55));
    const g = play(hunting, quiet);
    expect(forecast(g).hunterCity).toBeNull();
    expect(endTurn(g).hunterCity).toBeNull();
  });

  it('can hit a clear character', () => {
    const g = withCharacter(lastLentByEmil(50), 'emil', { stepsCleared: 4 });
    expect(endTurn(g).characters.emil.health).toBe(2);
  });
});

describe('losing', () => {
  const exposedLuzOnTurnThree = (): GameState =>
    withCharacter({ ...newGame(), turn: 3, trace: 60, mostRecentLender: 'luz' }, 'luz', {
      activity: 'lent',
    });

  it('adds local and hunter strikes before doubling, and captures at 0 health', () => {
    const g = exposedLuzOnTurnThree();
    expect(forecast(g).damage.luz).toBe(4);
    const after = endTurn(g);
    expect(after.characters.luz.health).toBe(0);
    expect(after.outcome).toEqual({ status: 'lost', reason: 'captured', captured: ['luz'] });
    expect(after.turn).toBe(3);
  });

  it('lists everyone captured together', () => {
    const g = withCharacter(exposedLuzOnTurnThree(), 'kai', { health: 1 });
    expect(endTurn(g).outcome).toEqual({
      status: 'lost',
      reason: 'captured',
      captured: ['kai', 'luz'],
    });
  });

  it('loses to trace before anyone is struck or the hunter moves', () => {
    const g: GameState = {
      ...newGame(),
      trace: 100,
      mostRecentLender: 'kai',
      hunterCity: 'emil',
    };
    expect(forecast(g)).toEqual({
      traceLoss: true,
      hunterCity: 'emil',
      damage: { awa: 0, kai: 0, luz: 0, emil: 0 },
    });
    const after = endTurn(g);
    expect(after.outcome).toEqual({ status: 'lost', reason: 'trace' });
    expect(after.characters).toEqual(g.characters);
    expect(after.hunterCity).toBe('emil');
    expect(after.turn).toBe(1);
  });

  it('loses Kai at the end of turn 5 if the player never acts', () => {
    let g = newGame();
    for (let turn = 1; turn <= 4; turn += 1) g = endTurn(g);
    expect(g.outcome).toEqual({ status: 'playing' });
    g = endTurn(g);
    expect(g.outcome).toEqual({ status: 'lost', reason: 'captured', captured: ['kai'] });
    expect(g.turn).toBe(5);
  });
});

describe('captureCause', () => {
  const lastTurn = (changes: Partial<GameState>): GameState => ({ ...newGame(), ...changes });
  const weakened = (state: GameState, id: CharacterId): GameState =>
    withCharacter(state, id, { health: 1 });

  it('names the own crisis alone', () => {
    const lost = endTurn(weakened(newGame(), 'kai'));
    expect(captureCause(lost, 'kai')).toEqual({
      local: true,
      hunter: false,
      exposed: false,
      damage: 1,
    });
  });

  it('names the hunter alone', () => {
    const lost = endTurn(weakened(lastTurn({ trace: 50, mostRecentLender: 'emil' }), 'emil'));
    expect(captureCause(lost, 'emil')).toEqual({
      local: false,
      hunter: true,
      exposed: false,
      damage: 1,
    });
  });

  it('names both strikes, and exposure', () => {
    const start = lastTurn({ turn: 3, trace: 60, mostRecentLender: 'luz' });
    const lost = endTurn(withCharacter(start, 'luz', { activity: 'lent' }));
    expect(captureCause(lost, 'luz')).toEqual({
      local: true,
      hunter: true,
      exposed: true,
      damage: 4,
    });
  });

  it('does not blame the crisis of a clear character', () => {
    const start = lastTurn({ trace: 50, mostRecentLender: 'kai' });
    const lost = endTurn(withCharacter(start, 'kai', { health: 1, stepsCleared: 4 }));
    expect(captureCause(lost, 'kai')).toEqual({
      local: false,
      hunter: true,
      exposed: false,
      damage: 1,
    });
  });
});

describe('end of turn', () => {
  it('resets activity, cover and Sync protection but keeps links, trace and Sync use', () => {
    const played: GameState = {
      ...play(newGame(), luzBorrowsEmil, kaiCovers),
      syncUsed: true,
      syncedThisTurn: true,
    };
    const g = endTurn(played);
    for (const character of Object.values(g.characters)) {
      expect(character).toMatchObject({ activity: 'idle', covered: false });
    }
    expect(g.syncedThisTurn).toBe(false);
    expect(g.links).toEqual([['luz', 'emil']]);
    expect(g.trace).toBe(15);
    expect(g.syncUsed).toBe(true);
  });

  it('changes nothing once the mission is over', () => {
    const won: GameState = { ...newGame(), outcome: { status: 'won' } };
    expect(endTurn(won)).toBe(won);
  });
});
