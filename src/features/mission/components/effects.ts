import { currentStep } from '../rules/createGame';
import { strikeOutlook } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState, type Skill } from '../rules/types';
import type { SessionAction } from '../session/sessionReducer';

export type SceneEffect =
  | { type: 'hit'; damage: number }
  | { type: 'blocked' }
  /** They moved on a step, by any means. */
  | { type: 'cleared' };

/** A skill on its way from its owner to a borrower. */
export type Beam = { from: CharacterId; to: CharacterId; skill: Skill };

export type Effects = {
  scenes: Partial<Record<CharacterId, SceneEffect>>;
  beam: Beam | null;
};

export const NO_EFFECTS: Effects = { scenes: {}, beam: null };

/** What an action visibly did. Going back shows nothing, as nothing new happened. */
export function effectsOf(before: GameState, action: SessionAction, after: GameState): Effects {
  switch (action.type) {
    case 'undo':
    case 'restart':
      return NO_EFFECTS;
    case 'endTurn':
      return { scenes: perScene((id) => strikeEffect(before, after, id)), beam: null };
    case 'play': {
      const scenes = perScene((id) =>
        after.characters[id].stepsCleared > before.characters[id].stepsCleared
          ? { type: 'cleared' }
          : null,
      );
      if (action.action.type !== 'borrow') return { scenes, beam: null };
      const { actor, lender } = action.action;
      const skill = currentStep(before, actor);
      return { scenes, beam: skill === null ? null : { from: lender, to: actor, skill } };
    }
  }
}

function strikeEffect(before: GameState, after: GameState, id: CharacterId): SceneEffect | null {
  const damage = before.characters[id].health - after.characters[id].health;
  if (damage > 0) return { type: 'hit', damage };
  const { localIn, hunter, blocked } = strikeOutlook(before, id);
  return blocked && (localIn === 0 || hunter) ? { type: 'blocked' } : null;
}

function perScene(effectOn: (id: CharacterId) => SceneEffect | null): Effects['scenes'] {
  const scenes: Effects['scenes'] = {};
  for (const id of CHARACTER_IDS) {
    const effect = effectOn(id);
    if (effect !== null) scenes[id] = effect;
  }
  return scenes;
}
