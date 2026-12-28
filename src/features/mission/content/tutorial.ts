import type { MissionDef, Skill } from '../rules/types';
import type { SessionAction } from '../session/sessionReducer';

/** A part of the screen that a step talks about, outlined while it does. */
export type Point = 'focus' | 'trace' | 'sync' | 'forecast' | 'scenes';

export type TutorialStep = {
  /** `tapping` is whether a scene has to be tapped to show its buttons, as on a phone. */
  text: (mission: MissionDef, tapping: boolean) => string;
  /** Shown instead while the borrow this step asks for is being previewed. */
  confirm?: (mission: MissionDef) => string;
  /** The one move that finishes the step, or `null` if the player only has to read it. */
  expects: SessionAction | null;
  point?: Point;
  /** The skill the step is about, shown beside it. */
  skill?: Skill;
};

/** Why every other button does nothing. */
export const LOCKED = 'Not part of this tutorial step.';

function press(word: string, name: string, tapping: boolean): string {
  return tapping ? `Tap ${name}, then press ${word}.` : `Press ${word} on ${name}'s card.`;
}

/**
 * The first three turns of the worked example, which end with Sync ready. The moves only make
 * sense for First Contact, so changing that mission means checking these.
 */
export const TUTORIAL: readonly TutorialStep[] = [
  {
    text: () =>
      'You play all four people. The big symbol is the skill each one needs now. ' +
      'Clear every symbol to win.',
    expects: null,
    point: 'scenes',
  },
  {
    text: (_, tapping) =>
      "Ren needs orange: Fight. Ren is orange, so it is Ren's own skill. " +
      press('Fight', 'Ren', tapping),
    skill: 'fight',
    expects: { type: 'play', action: { type: 'use', actor: 'ren' } },
  },
  {
    text: ({ actionFocus, focusPerTurn }, tapping) =>
      `That used ${String(actionFocus)} of your ${String(focusPerTurn)} Focus. ` +
      `Sol needs yellow: Hack. Nils is yellow. ${press('Hack', 'Sol', tapping)}`,
    confirm: ({ borrowTrace }) =>
      `A loan costs ${String(borrowTrace)}% trace, ` +
      'and damage to Nils doubles this turn. Press Confirm.',
    skill: 'hack',
    expects: { type: 'play', action: { type: 'borrow', actor: 'sol', lender: 'nils' } },
    point: 'focus',
  },
  {
    text: ({ hunterAt, lossAt }) =>
      `The red bar is your trace. At ${String(hunterAt)}% a hunter comes; end a turn at ` +
      `${String(lossAt)}% and you lose. Go quiet lowers it.`,
    expects: null,
    point: 'trace',
  },
  {
    text: ({ strikeDamage }, tapping) =>
      `Ren's red Now badge means a strike this turn, for ${String(strikeDamage)} health. ` +
      press('Cover', 'Ren', tapping),
    expects: { type: 'play', action: { type: 'cover', target: 'ren' } },
  },
  {
    text: () =>
      'The shield will block it. The line above End turn says nobody gets hurt. Press End turn.',
    expects: { type: 'endTurn' },
    point: 'forecast',
  },
  {
    text: (_, tapping) =>
      `Your Focus is back. Ada needs orange: Fight. Ren is orange. ${press('Fight', 'Ada', tapping)}`,
    confirm: () =>
      'Lending cracks Ren until the turn ends, but no strike on Ren is due. Press Confirm.',
    skill: 'fight',
    expects: { type: 'play', action: { type: 'borrow', actor: 'ada', lender: 'ren' } },
    point: 'focus',
  },
  {
    text: (_, tapping) =>
      "Sol needs purple: Slip. That is Sol's own skill, so it adds no trace. " +
      press('Slip', 'Sol', tapping),
    skill: 'slip',
    expects: { type: 'play', action: { type: 'use', actor: 'sol' } },
  },
  {
    text: (_, tapping) =>
      `Nils needs yellow: Hack, which is Nils's own skill. ${press('Hack', 'Nils', tapping)}`,
    skill: 'hack',
    expects: { type: 'play', action: { type: 'use', actor: 'nils' } },
  },
  {
    text: ({ strikeDamage }) =>
      `You have no Focus left to cover Ada, who will lose ${String(strikeDamage)} health. ` +
      'Three cleared steps are worth it. Press End turn.',
    expects: { type: 'endTurn' },
    point: 'forecast',
  },
  {
    text: (_, tapping) =>
      'Each turn, a person either clears a step or lends. ' +
      `Ada needs blue: Treat, Ada's own skill. ${press('Treat', 'Ada', tapping)}`,
    skill: 'treat',
    expects: { type: 'play', action: { type: 'use', actor: 'ada' } },
  },
  {
    text: (_, tapping) => `Ren needs purple: Slip. Sol is purple. ${press('Slip', 'Ren', tapping)}`,
    confirm: ({ strikeDamage, exposedMultiplier }) =>
      'Careful: Sol is about to be struck, and lending makes that ' +
      `${String(strikeDamage * exposedMultiplier)} damage. You can cover Sol next. Press Confirm.`,
    skill: 'slip',
    expects: { type: 'play', action: { type: 'borrow', actor: 'ren', lender: 'sol' } },
  },
  {
    text: ({ exposedMultiplier }, tapping) =>
      `Cracks and x${String(exposedMultiplier)} beside a red Now badge: the pair to watch for. ` +
      press('Cover', 'Sol', tapping),
    expects: { type: 'play', action: { type: 'cover', target: 'sol' } },
  },
  {
    text: ({ syncFocus, syncTrace }) =>
      'One ring now joins all four faces. That unlocks Sync: once, everyone clears a step, for ' +
      `${String(syncFocus)} Focus and ${String(syncTrace)}% trace.`,
    expects: null,
    point: 'sync',
  },
  {
    text: ({ syncFocus }) =>
      `Ren will take a small hit. Next turn you will have the ${String(syncFocus)} Focus ` +
      'that Sync needs. Press End turn.',
    expects: { type: 'endTurn' },
    point: 'forecast',
  },
  {
    text: () =>
      'Now it is up to you. Look for red badges, match the colours, and watch the red bar. ' +
      'Stuck? Press How to play.',
    expects: null,
  },
];

/** Whether a move is the one the step asks for. */
export function isExpected(step: TutorialStep, action: SessionAction): boolean {
  const { expects } = step;
  if (expects?.type !== 'play' || action.type !== 'play') return expects?.type === action.type;
  const [wanted, made] = [expects.action, action.action];
  switch (wanted.type) {
    case 'use':
      return made.type === 'use' && made.actor === wanted.actor;
    case 'borrow':
      return made.type === 'borrow' && made.actor === wanted.actor && made.lender === wanted.lender;
    case 'cover':
      return made.type === 'cover' && made.target === wanted.target;
    case 'quiet':
    case 'sync':
      return made.type === wanted.type;
  }
}
