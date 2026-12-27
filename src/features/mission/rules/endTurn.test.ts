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

const adaBorrowsRen: PlayerAction = { type: 'borrow', actor: 'ada', lender: 'ren' };
const solBorrowsNils: PlayerAction = { type: 'borrow', actor: 'sol', lender: 'nils' };
const renCovers: PlayerAction = { type: 'cover', target: 'ren' };
const quiet: PlayerAction = { type: 'quiet' };

describe('local strikes', () => {
  it('strikes the scheduled character and starts the next turn', () => {
    const g = endTurn(newGame());
    expect(g.characters.ren.health).toBe(2);
    expect(g.characters.ada.health).toBe(3);
    expect(g.characters.sol.health).toBe(3);
    expect(g.characters.nils.health).toBe(3);
    expect(g.turn).toBe(2);
    expect(g.focus).toBe(3);
    expect(g.outcome).toEqual({ status: 'playing' });
  });

  it('doubles damage to an exposed character', () => {
    const g = play(newGame(), adaBorrowsRen);
    expect(forecast(g).damage.ren).toBe(2);
    expect(endTurn(g).characters.ren.health).toBe(1);
  });

  it('deals no damage to a covered character, even when exposed', () => {
    const g = play(newGame(), adaBorrowsRen, renCovers);
    expect(forecast(g).damage.ren).toBe(0);
    expect(endTurn(g).characters.ren.health).toBe(3);
  });

  it('spares clear characters', () => {
    const g = withCharacter(newGame(), 'ren', { stepsCleared: 4 });
    expect(endTurn(g).characters.ren.health).toBe(3);
  });

  it('deals no damage on a turn with Sync', () => {
    const g: GameState = { ...play(newGame(), adaBorrowsRen), syncedThisTurn: true };
    expect(forecast(g).damage).toEqual({ ada: 0, ren: 0, sol: 0, nils: 0 });
    expect(endTurn(g).characters.ren.health).toBe(3);
  });

  it('reads the strike damage and exposed multiplier from the mission', () => {
    const mission: MissionDef = { ...FIRST_CONTACT, strikeDamage: 2, exposedMultiplier: 3 };
    expect(forecast(newGame(mission)).damage.ren).toBe(2);
    expect(forecast(play(newGame(mission), adaBorrowsRen)).damage.ren).toBe(6);
  });
});

describe('turnsUntilStrike', () => {
  it('counts the turns until the next local strike', () => {
    const g = newGame();
    expect(turnsUntilStrike(g, 'ren')).toBe(0);
    expect(turnsUntilStrike(g, 'ada')).toBe(1);
    expect(turnsUntilStrike(g, 'sol')).toBe(2);
    expect(turnsUntilStrike(g, 'nils')).toBe(3);
    expect(turnsUntilStrike({ ...g, turn: 4 }, 'sol')).toBe(2);
  });

  it('is null for a clear character', () => {
    const g = withCharacter(newGame(), 'ren', { stepsCleared: 4 });
    expect(turnsUntilStrike(g, 'ren')).toBeNull();
  });
});

describe('the hunter', () => {
  const lastLentByNils = (trace: number): GameState => ({
    ...newGame(),
    trace,
    mostRecentLender: 'nils',
  });

  it('stays away below the threshold', () => {
    const g = lastLentByNils(45);
    expect(forecast(g).hunterCity).toBeNull();
    expect(endTurn(g)).toMatchObject({ hunterCity: null });
    expect(endTurn(g).characters.nils.health).toBe(3);
  });

  it('strikes the most recent lender from the threshold up', () => {
    const g = lastLentByNils(50);
    expect(forecast(g).hunterCity).toBe('nils');
    expect(endTurn(g).hunterCity).toBe('nils');
    expect(endTurn(g).characters.nils.health).toBe(2);
  });

  it('does not come while nobody has lent', () => {
    const g: GameState = { ...newGame(), trace: 60 };
    expect(forecast(g).hunterCity).toBeNull();
    expect(endTurn(g).hunterCity).toBeNull();
  });

  it('follows a new lender', () => {
    const hunting = endTurn(lastLentByNils(50));
    const g = endTurn(
      play(hunting, { type: 'borrow', actor: 'sol', lender: 'nils' }, adaBorrowsRen),
    );
    expect(g.hunterCity).toBe('ren');
  });

  it('leaves when trace drops below the threshold', () => {
    const hunting = endTurn(lastLentByNils(55));
    const g = play(hunting, quiet);
    expect(forecast(g).hunterCity).toBeNull();
    expect(endTurn(g).hunterCity).toBeNull();
  });

  it('can hit a clear character', () => {
    const g = withCharacter(lastLentByNils(50), 'nils', { stepsCleared: 4 });
    expect(endTurn(g).characters.nils.health).toBe(2);
  });
});

describe('losing', () => {
  const exposedSolOnTurnThree = (): GameState =>
    withCharacter({ ...newGame(), turn: 3, trace: 60, mostRecentLender: 'sol' }, 'sol', {
      activity: 'lent',
    });

  it('adds local and hunter strikes before doubling, and captures at 0 health', () => {
    const g = exposedSolOnTurnThree();
    expect(forecast(g).damage.sol).toBe(4);
    const after = endTurn(g);
    expect(after.characters.sol.health).toBe(0);
    expect(after.outcome).toEqual({ status: 'lost', reason: 'captured', captured: ['sol'] });
    expect(after.turn).toBe(3);
  });

  it('lists everyone captured together', () => {
    const g = withCharacter(exposedSolOnTurnThree(), 'ren', { health: 1 });
    expect(endTurn(g).outcome).toEqual({
      status: 'lost',
      reason: 'captured',
      captured: ['ren', 'sol'],
    });
  });

  it('loses to trace before anyone is struck or the hunter moves', () => {
    const g: GameState = {
      ...newGame(),
      trace: 100,
      mostRecentLender: 'ren',
      hunterCity: 'nils',
    };
    expect(forecast(g)).toEqual({
      traceLoss: true,
      hunterCity: 'nils',
      damage: { ada: 0, ren: 0, sol: 0, nils: 0 },
    });
    const after = endTurn(g);
    expect(after.outcome).toEqual({ status: 'lost', reason: 'trace' });
    expect(after.characters).toEqual(g.characters);
    expect(after.hunterCity).toBe('nils');
    expect(after.turn).toBe(1);
  });

  it('loses Ren at the end of turn 5 if the player never acts', () => {
    let g = newGame();
    for (let turn = 1; turn <= 4; turn += 1) g = endTurn(g);
    expect(g.outcome).toEqual({ status: 'playing' });
    g = endTurn(g);
    expect(g.outcome).toEqual({ status: 'lost', reason: 'captured', captured: ['ren'] });
    expect(g.turn).toBe(5);
  });
});

describe('captureCause', () => {
  const lastTurn = (changes: Partial<GameState>): GameState => ({ ...newGame(), ...changes });
  const weakened = (state: GameState, id: CharacterId): GameState =>
    withCharacter(state, id, { health: 1 });

  it('names the own crisis alone', () => {
    const lost = endTurn(weakened(newGame(), 'ren'));
    expect(captureCause(lost, 'ren')).toEqual({
      local: true,
      hunter: false,
      exposed: false,
      damage: 1,
    });
  });

  it('names the hunter alone', () => {
    const lost = endTurn(weakened(lastTurn({ trace: 50, mostRecentLender: 'nils' }), 'nils'));
    expect(captureCause(lost, 'nils')).toEqual({
      local: false,
      hunter: true,
      exposed: false,
      damage: 1,
    });
  });

  it('names both strikes, and exposure', () => {
    const start = lastTurn({ turn: 3, trace: 60, mostRecentLender: 'sol' });
    const lost = endTurn(withCharacter(start, 'sol', { activity: 'lent' }));
    expect(captureCause(lost, 'sol')).toEqual({
      local: true,
      hunter: true,
      exposed: true,
      damage: 4,
    });
  });

  it('does not blame the crisis of a clear character', () => {
    const start = lastTurn({ trace: 50, mostRecentLender: 'ren' });
    const lost = endTurn(withCharacter(start, 'ren', { health: 1, stepsCleared: 4 }));
    expect(captureCause(lost, 'ren')).toEqual({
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
      ...play(newGame(), solBorrowsNils, renCovers),
      syncUsed: true,
      syncedThisTurn: true,
    };
    const g = endTurn(played);
    for (const character of Object.values(g.characters)) {
      expect(character).toMatchObject({ activity: 'idle', covered: false });
    }
    expect(g.syncedThisTurn).toBe(false);
    expect(g.links).toEqual([['sol', 'nils']]);
    expect(g.trace).toBe(15);
    expect(g.syncUsed).toBe(true);
  });

  it('changes nothing once the mission is over', () => {
    const won: GameState = { ...newGame(), outcome: { status: 'won' } };
    expect(endTurn(won)).toBe(won);
  });
});
