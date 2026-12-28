import { currentStep } from './createGame';
import { addLink, allConnected } from './links';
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
  const over = missionOverReason(state);
  if (over !== null) return blocked(over);
  // Sync has its own Focus cost and reasons, so it skips the check for the other actions.
  if (action.type === 'sync') return sync(state);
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
  }
}

/** Why nothing more can be done in a finished mission, or `null` while it is being played. */
function missionOverReason(state: GameState): string | null {
  return state.outcome.status === 'playing' ? null : 'The mission is over.';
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
    moments: [
      ...state.moments,
      { type: 'borrow', actor, step: state.characters[actor].stepsCleared },
    ],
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

/** Clears a step for everyone at once, whatever it needs. Nobody's activity changes. */
function sync(state: GameState): ActionResult {
  const { syncFocus, syncTrace } = state.mission;
  // The order of these checks decides which reason the player sees.
  if (state.syncUsed) return blocked('Sync can only be used once.');
  if (!allConnected(state.links)) return blocked('Link all four characters first.');
  if (state.focus < syncFocus) return blocked(`Sync needs all ${String(syncFocus)} Focus.`);

  const advanced = CHARACTER_IDS.reduce<GameState>(advanceStep, state);
  const synced = winIfAllClear({
    ...advanced,
    focus: state.focus - syncFocus,
    trace: state.trace + syncTrace,
    moments: [...state.moments, { type: 'sync' }],
    syncUsed: true,
    syncedThisTurn: true,
  });
  return { ok: true, state: synced };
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
  return winIfAllClear(withCharacter(advanceStep(state, actor), actor, { activity: 'acted' }));
}

/** Moves a character past their current step. A clear character is left as they are. */
function advanceStep(state: GameState, id: CharacterId): GameState {
  if (currentStep(state, id) === null) return state;
  return withCharacter(state, id, { stepsCleared: state.characters[id].stepsCleared + 1 });
}

function winIfAllClear(state: GameState): GameState {
  const won = CHARACTER_IDS.every((id) => currentStep(state, id) === null);
  return won ? { ...state, outcome: { status: 'won' } } : state;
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

export function skillName(skill: Skill): string {
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}
