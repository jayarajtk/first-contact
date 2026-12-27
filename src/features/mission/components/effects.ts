import type { PlayerAction } from '../rules/applyAction';
import { strikeOutlook } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState, type Skill } from '../rules/types';
import type { SessionAction } from '../session/sessionReducer';

/** What struck, or tried to. */
export type Striker = 'crisis' | 'hunter';

/** What someone is seen to do. */
export type Move = Skill | 'sync';

export type SceneEffect =
  | { type: 'hit'; damage: number; by: readonly Striker[] }
  | { type: 'blocked'; by: readonly Striker[] }
  /** They moved on a step, by any means. */
  | { type: 'cleared' };

/** A skill on its way from its owner to a borrower. */
export type Beam = { from: CharacterId; to: CharacterId; skill: Skill };

export type Effects = {
  scenes: Partial<Record<CharacterId, SceneEffect>>;
  /** Everyone who makes a move. In a borrow, both people make the same one. */
  moves: Partial<Record<CharacterId, Move>>;
  beam: Beam | null;
  /** Whether the trace was just brought down. */
  quiet: boolean;
};

export const NO_EFFECTS: Effects = { scenes: {}, moves: {}, beam: null, quiet: false };

/** What an action visibly did. Going back shows nothing, as nothing new happened. */
export function effectsOf(before: GameState, action: SessionAction, after: GameState): Effects {
  switch (action.type) {
    case 'undo':
    case 'restart':
      return NO_EFFECTS;
    case 'endTurn':
      return { ...NO_EFFECTS, scenes: perScene((id) => strikeEffect(before, after, id)) };
    case 'play': {
      const scenes = perScene((id) =>
        after.characters[id].stepsCleared > before.characters[id].stepsCleared
          ? { type: 'cleared' }
          : null,
      );
      return { ...NO_EFFECTS, scenes, ...moveEffects(before, action.action) };
    }
  }
}

function moveEffects(before: GameState, action: PlayerAction): Partial<Effects> {
  switch (action.type) {
    case 'use':
      return { moves: { [action.actor]: before.mission.characters[action.actor].skill } };
    case 'borrow': {
      const { actor, lender } = action;
      const { skill } = before.mission.characters[lender];
      return {
        moves: { [actor]: skill, [lender]: skill },
        beam: { from: lender, to: actor, skill },
      };
    }
    case 'sync':
      return { moves: { ada: 'sync', ren: 'sync', sol: 'sync', nils: 'sync' } };
    case 'quiet':
      return { quiet: true };
    case 'cover':
      return {};
  }
}

function strikeEffect(before: GameState, after: GameState, id: CharacterId): SceneEffect | null {
  const damage = before.characters[id].health - after.characters[id].health;
  const { localIn, hunter, blocked } = strikeOutlook(before, id);
  const by: Striker[] = [];
  if (localIn === 0) by.push('crisis');
  if (hunter) by.push('hunter');
  if (damage > 0) return { type: 'hit', damage, by };
  return blocked && by.length > 0 ? { type: 'blocked', by } : null;
}

function perScene(effectOn: (id: CharacterId) => SceneEffect | null): Effects['scenes'] {
  const scenes: Effects['scenes'] = {};
  for (const id of CHARACTER_IDS) {
    const effect = effectOn(id);
    if (effect !== null) scenes[id] = effect;
  }
  return scenes;
}
