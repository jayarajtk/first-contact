import { TUTORIAL } from '../content/tutorial';
import type { PlayerAction } from '../rules/applyAction';
import { CRISES_OF } from '../rules/crises';
import { FIRST_CONTACT } from '../rules/firstContact';
import {
  CHARACTER_IDS,
  type CharacterDef,
  type CharacterId,
  type MissionDef,
  type Skill,
} from '../rules/types';
import {
  createSession,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from './sessionReducer';

const KEY = 'first-contact.mission';
/** Raise this when a change to the rules would make old moves come out differently. */
const VERSION = 1;
/** Far more than any mission takes. */
const MOST_MOVES = 500;

/** Something that moved the mission on. Undone moves are not among them. */
export type Move = Extract<SessionAction, { type: 'play' | 'endTurn' }>;

export type Progress = {
  mission: MissionDef;
  moves: readonly Move[];
  /** The tutorial step being shown, or `null` outside the tutorial. */
  lesson: number | null;
  /** The most stars already won with this mission, so that they are not counted twice. */
  best: number;
};

export type SavedMission = Progress & { session: SessionState };

/** Keeps a mission in this browser, so that it outlives the page. */
export function saveMission(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...progress }));
  } catch {
    // Some browsers refuse all storage in private windows. The game is just as playable.
  }
}

export function forgetMission(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // As above: then there is nothing to forget.
  }
}

/**
 * The unfinished mission kept in this browser, or `null` if there is none that makes sense. Its moves
 * are made again by the rules, so whatever was stored cannot lead to an impossible position.
 */
export function readMission(): SavedMission | null {
  const stored = readStored();
  if (!isRecord(stored) || stored.version !== VERSION) return null;
  const mission = missionFrom(stored.mission);
  const moves = movesFrom(stored.moves);
  if (mission === null || moves === null) return null;
  const session = replay(mission, moves);
  if (session === null) return null;
  const best = isWhole(stored.best, 0, 3) ? stored.best : 0;
  return { mission, moves, session, best, lesson: lessonFrom(stored.lesson, moves) };
}

function readStored(): unknown {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function replay(mission: MissionDef, moves: readonly Move[]): SessionState | null {
  let session = createSession(mission);
  for (const move of moves) {
    const next = sessionReducer(session, move);
    // The rules refused it.
    if (next === session) return null;
    session = next;
  }
  return session.game.outcome.status === 'playing' ? session : null;
}

/** A tutorial step only fits the moves that lead up to it. */
function lessonFrom(value: unknown, moves: readonly Move[]): number | null {
  if (!isWhole(value, 0, TUTORIAL.length - 1)) return null;
  const asked = TUTORIAL.slice(0, value).filter(({ expects }) => expects !== null);
  return asked.length === moves.length ? value : null;
}

/** Only what differs between missions is taken from the store. The rest is the game's own. */
function missionFrom(value: unknown): MissionDef | null {
  if (!isRecord(value) || !isRecord(value.characters)) return null;
  const { target, telling, characters } = value;
  if (target !== null && !isWhole(target, 1, 99)) return null;
  if (telling !== 0 && telling !== 1) return null;
  const awa = characterFrom('awa', characters.awa);
  const kai = characterFrom('kai', characters.kai);
  const luz = characterFrom('luz', characters.luz);
  const emil = characterFrom('emil', characters.emil);
  if (awa === null || kai === null || luz === null || emil === null) return null;
  return { ...FIRST_CONTACT, target, telling, characters: { awa, kai, luz, emil } };
}

function characterFrom(id: CharacterId, value: unknown): CharacterDef | null {
  if (!isRecord(value)) return null;
  const { steps, strikeEvery, strikeOffset } = value;
  const crisis = CRISES_OF[id].find((each) => each === value.crisis);
  if (crisis === undefined || !isSteps(steps)) return null;
  if (!isWhole(strikeEvery, 1, 9) || !isWhole(strikeOffset, 0, strikeEvery - 1)) return null;
  return { ...FIRST_CONTACT.characters[id], crisis, steps, strikeEvery, strikeOffset };
}

function movesFrom(value: unknown): Move[] | null {
  if (!Array.isArray(value) || value.length > MOST_MOVES) return null;
  const moves = value.map(moveFrom).filter((move) => move !== null);
  return moves.length === value.length ? moves : null;
}

function moveFrom(value: unknown): Move | null {
  if (!isRecord(value)) return null;
  if (value.type === 'endTurn') return { type: 'endTurn' };
  const action = value.type === 'play' ? actionFrom(value.action) : null;
  return action === null ? null : { type: 'play', action };
}

function actionFrom(value: unknown): PlayerAction | null {
  if (!isRecord(value)) return null;
  const { type, actor, lender, target } = value;
  switch (type) {
    case 'use':
      return isCharacter(actor) ? { type, actor } : null;
    case 'borrow':
      return isCharacter(actor) && isCharacter(lender) ? { type, actor, lender } : null;
    case 'cover':
      return isCharacter(target) ? { type, target } : null;
    case 'quiet':
    case 'sync':
      return { type };
    default:
      return null;
  }
}

const SKILLS: readonly unknown[] = ['treat', 'fight', 'slip', 'hack'] satisfies Skill[];

function isSteps(value: unknown): value is Skill[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 6 &&
    value.every((step) => SKILLS.includes(step))
  );
}

function isCharacter(value: unknown): value is CharacterId {
  return CHARACTER_IDS.some((id) => id === value);
}

function isWhole(value: unknown, least: number, most: number): value is number {
  return Number.isSafeInteger(value) && Number(value) >= least && Number(value) <= most;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
