import { currentStep } from './createGame';
import { addLink } from './links';
import {
  CHARACTER_IDS,
  type CharacterId,
  type CharacterState,
  type GameState,
  type Skill,
} from './types';

export type PlayerAction =
  | { type: 'use'; actor: CharacterId }
  | { type: 'borrow'; actor: CharacterId; lender: CharacterId }
  | { type: 'cover'; target: CharacterId }
  | { type: 'quiet' }
  | { type: 'sync' };

export type ActionResult = { ok: true; state: GameState } | { ok: false; reason: string };

/** Validates and applies one action. A blocked action costs nothing. */
export function applyAction(state: GameState, action: PlayerAction): ActionResult {
  if (state.outcome.status !== 'playing') return blocked('The mission is over.');
  if (state.focus < state.mission.actionFocus) return blocked('Not enough Focus.');

  switch (action.type) {
    case 'use':
      return applyOwnSkill(state, action.actor);
    case 'borrow':
      return borrow(state, action.actor, action.lender);
    case 'cover':
      return cover(state, action.target);
    case 'quiet':
      return goQuiet(state);
    case 'sync':
      return blocked('Sync is not ready.');
  }
}

function applyOwnSkill(state: GameState, actor: CharacterId): ActionResult {
  const step = currentStep(state, actor);
  if (step === null) return blocked(`${nameOf(state, actor)} is already clear.`);
  const busy = busyReason(state, actor);
  if (busy !== null) return blocked(busy);
  const { skill } = state.mission.characters[actor];
  if (skill !== step) {
    return blocked(`${nameOf(state, actor)} needs ${skillName(step)}, not ${skillName(skill)}.`);
  }
  return spendFocus(clearStep(state, actor));
}

function borrow(state: GameState, actor: CharacterId, lender: CharacterId): ActionResult {
  const step = currentStep(state, actor);
  if (step === null) return blocked(`${nameOf(state, actor)} is already clear.`);
  // The order of these checks decides which reason the player sees.
  const busy = busyReason(state, actor) ?? busyReason(state, lender);
  if (busy !== null) return blocked(busy);
  const { skill } = state.mission.characters[lender];
  if (skill !== step) {
    return blocked(
      `${nameOf(state, actor)} needs ${skillName(step)}, ` +
        `but ${nameOf(state, lender)} has ${skillName(skill)}.`,
    );
  }
  if (actor === lender) {
    return blocked(`${nameOf(state, actor)} cannot borrow from themselves.`);
  }

  const cleared = clearStep(state, actor);
  return spendFocus({
    ...withCharacter(cleared, lender, { activity: 'lent' }),
    trace: state.trace + state.mission.borrowTrace,
    links: addLink(state.links, actor, lender),
    mostRecentLender: lender,
  });
}

function cover(state: GameState, target: CharacterId): ActionResult {
  if (state.characters[target].covered) {
    return blocked(`${nameOf(state, target)} is already in cover.`);
  }
  return spendFocus(withCharacter(state, target, { covered: true }));
}

function goQuiet(state: GameState): ActionResult {
  if (state.trace === 0) return blocked('There is no trace to reduce.');
  return spendFocus({ ...state, trace: Math.max(0, state.trace - state.mission.quietTrace) });
}

/** Why a character cannot clear a step or lend this turn, or `null` if they can. */
function busyReason(state: GameState, id: CharacterId): string | null {
  const name = nameOf(state, id);
  switch (state.characters[id].activity) {
    case 'idle':
      return null;
    case 'acted':
      return `${name} has already acted this turn.`;
    case 'lent':
      return `${name} has already lent this turn.`;
  }
}

/** Marks the actor's current step as cleared, winning the mission if it was the last one. */
function clearStep(state: GameState, actor: CharacterId): GameState {
  const next = withCharacter(state, actor, {
    stepsCleared: state.characters[actor].stepsCleared + 1,
    activity: 'acted',
  });
  const won = CHARACTER_IDS.every((id) => currentStep(next, id) === null);
  return won ? { ...next, outcome: { status: 'won' } } : next;
}

function withCharacter(
  state: GameState,
  id: CharacterId,
  changes: Partial<CharacterState>,
): GameState {
  return {
    ...state,
    characters: { ...state.characters, [id]: { ...state.characters[id], ...changes } },
  };
}

function spendFocus(state: GameState): ActionResult {
  return { ok: true, state: { ...state, focus: state.focus - state.mission.actionFocus } };
}

function blocked(reason: string): ActionResult {
  return { ok: false, reason };
}

function nameOf(state: GameState, id: CharacterId): string {
  return state.mission.characters[id].name;
}

function skillName(skill: Skill): string {
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}
