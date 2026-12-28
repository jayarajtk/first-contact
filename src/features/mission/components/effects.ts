import type { PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { strikeOutlook } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState, type Skill } from '../rules/types';
import type { SessionAction } from '../session/sessionReducer';

/** What struck, or tried to. */
export type Striker = 'crisis' | 'hunter';

/** What someone is seen to do. */
export type Move = Skill | 'sync';

export type SceneEffect =
  | { type: 'hit'; damage: number; by: readonly Striker[]; settled?: boolean }
  | { type: 'blocked'; by: readonly Striker[]; settled?: boolean }
  /** A turn ended without a strike on them. */
  | { type: 'unhurt'; settled?: boolean }
  /** A turn ended with nothing left to strike them. */
  | { type: 'free'; settled?: boolean }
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
  /** Whose scene the hunter has just turned up in. */
  hunterTo: CharacterId | null;
  /** Who has just taken cover. */
  shieldOn: CharacterId | null;
  /** After a turn, everyone in the order their scenes play. Otherwise nobody. */
  order: readonly CharacterId[];
};

export const NO_EFFECTS: Effects = {
  scenes: {},
  moves: {},
  beam: null,
  quiet: false,
  hunterTo: null,
  shieldOn: null,
  order: [],
};

/**
 * The same effects once they have played: strikes still say what they did, but nothing moves. For
 * when motion is switched on or off, which would otherwise play the last move again.
 */
export function settled({ scenes }: Effects): Effects {
  return {
    ...NO_EFFECTS,
    scenes: perScene((id) => {
      const effect = scenes[id];
      if (effect === undefined || effect.type === 'cleared') return null;
      return 'by' in effect ? { ...effect, by: [], settled: true } : { ...effect, settled: true };
    }),
  };
}

/** What an action visibly did. Going back shows nothing, as nothing new happened. */
export function effectsOf(before: GameState, action: SessionAction, after: GameState): Effects {
  const hunterTo = hunterArrival(before, after);
  switch (action.type) {
    case 'undo':
    case 'restart':
      return NO_EFFECTS;
    case 'endTurn': {
      const scenes = perScene((id) => strikeEffect(before, after, id));
      const last = struckHardest(scenes);
      const others = CHARACTER_IDS.filter((id) => id !== last);
      return {
        ...NO_EFFECTS,
        scenes,
        hunterTo,
        order: last === null ? others : [...others, last],
      };
    }
    case 'play': {
      const scenes = perScene((id) =>
        after.characters[id].stepsCleared > before.characters[id].stepsCleared
          ? { type: 'cleared' }
          : null,
      );
      return { ...NO_EFFECTS, scenes, hunterTo, ...moveEffects(before, action.action) };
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
      return { moves: { awa: 'sync', kai: 'sync', luz: 'sync', emil: 'sync' } };
    case 'quiet':
      return { quiet: true };
    case 'cover':
      return { shieldOn: action.target };
  }
}

/** Where the hunter is about to strike and was not before. */
function hunterArrival(before: GameState, after: GameState): CharacterId | null {
  const hunted = (game: GameState) => CHARACTER_IDS.find((id) => strikeOutlook(game, id).hunter);
  const to = hunted(after);
  return to === undefined || to === hunted(before) ? null : to;
}

function strikeEffect(before: GameState, after: GameState, id: CharacterId): SceneEffect {
  const damage = before.characters[id].health - after.characters[id].health;
  const { localIn, hunter, blocked } = strikeOutlook(before, id);
  const by: Striker[] = [];
  if (localIn === 0) by.push('crisis');
  if (hunter) by.push('hunter');
  if (damage > 0) return { type: 'hit', damage, by };
  if (blocked && by.length > 0) return { type: 'blocked', by };
  return { type: currentStep(after, id) === null ? 'free' : 'unhurt' };
}

function perScene(effectOn: (id: CharacterId) => SceneEffect | null): Effects['scenes'] {
  const scenes: Effects['scenes'] = {};
  for (const id of CHARACTER_IDS) {
    const effect = effectOn(id);
    if (effect !== null) scenes[id] = effect;
  }
  return scenes;
}

/** Whether a scene shows anything of a set of effects. */
export function touches({ scenes, moves }: Effects, id: CharacterId): boolean {
  return scenes[id] !== undefined || moves[id] !== undefined;
}

/** Whether a turn has just ended with nobody hurt. */
export function everyoneSafe({ order, scenes }: Effects): boolean {
  return order.length > 0 && order.every((id) => scenes[id]?.type !== 'hit');
}

/** Whose scene to look at after a turn: whoever was hurt most, if anyone was. */
export function struckHardest(scenes: Effects['scenes']): CharacterId | null {
  const damageTo = (id: CharacterId) => {
    const effect = scenes[id];
    return effect?.type === 'hit' && effect.settled !== true ? effect.damage : 0;
  };
  const worst = CHARACTER_IDS.reduce((most, id) => (damageTo(id) > damageTo(most) ? id : most));
  return damageTo(worst) > 0 ? worst : null;
}
