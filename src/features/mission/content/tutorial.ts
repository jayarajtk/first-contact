import type { MissionDef, Skill } from '../rules/types';
import type { SessionAction } from '../session/sessionReducer';

/** A part of the screen that a step talks about, outlined while it does. */
export type Point = 'focus' | 'trace' | 'sync' | 'forecast' | 'scenes';

export type TutorialStep = {
  text: (mission: MissionDef) => string;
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
    text: () =>
      "Ren needs orange: Fight. Ren is orange, so it is Ren's own skill. " +
      "Press Fight on Ren's card.",
    skill: 'fight',
    expects: { type: 'play', action: { type: 'use', actor: 'ren' } },
  },
  {
    text: ({ actionFocus, focusPerTurn }) =>
      `That used ${String(actionFocus)} of your ${String(focusPerTurn)} Focus. ` +
      "Sol needs yellow: Hack. Nils is yellow. Press Hack on Sol's card.",
    confirm: ({ borrowTrace }) =>
      `The beam shows the loan. It costs ${String(borrowTrace)}% trace, ` +
      'and damage to Nils doubles this turn. Press Confirm.',
    skill: 'hack',
    expects: { type: 'play', action: { type: 'borrow', actor: 'sol', lender: 'nils' } },
    point: 'focus',
  },
  {
    text: ({ hunterAt, lossAt }) =>
      `The red bar is your trace. At ${String(hunterAt)}% the eye opens and a hunter comes. ` +
      `End a turn at ${String(lossAt)}% and you lose.`,
    expects: null,
    point: 'trace',
  },
  {
    text: ({ strikeDamage }) =>
      `Ren's red Now badge means a strike this turn, for ${String(strikeDamage)} health. ` +
      "Press Cover on Ren's card.",
    expects: { type: 'play', action: { type: 'cover', target: 'ren' } },
  },
  {
    text: () =>
      'The shield will block it. The line above End turn says nobody gets hurt. Press End turn.',
    expects: { type: 'endTurn' },
    point: 'forecast',
  },
  {
    text: () =>
      "Your Focus is back. Ada needs orange: Fight. Ren is orange. Press Fight on Ada's card.",
    confirm: () =>
      'Lending cracks Ren until the turn ends, but no strike on Ren is due. Press Confirm.',
    skill: 'fight',
    expects: { type: 'play', action: { type: 'borrow', actor: 'ada', lender: 'ren' } },
    point: 'focus',
  },
  {
    text: () =>
      "Sol needs purple: Slip. That is Sol's own skill, so it adds no trace. " +
      "Press Slip on Sol's card.",
    skill: 'slip',
    expects: { type: 'play', action: { type: 'use', actor: 'sol' } },
  },
  {
    text: () => "Nils needs yellow: Hack, which is Nils's own skill. Press Hack on Nils's card.",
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
    text: () =>
      'Each turn, a person either clears a step or lends. ' +
      "Ada needs blue: Treat, Ada's own skill. Press Treat on Ada's card.",
    skill: 'treat',
    expects: { type: 'play', action: { type: 'use', actor: 'ada' } },
  },
  {
    text: () => "Ren needs purple: Slip. Sol is purple. Press Slip on Ren's card.",
    confirm: ({ strikeDamage, exposedMultiplier }) =>
      'Careful: Sol is about to be struck, and lending makes that ' +
      `${String(strikeDamage * exposedMultiplier)} damage. You can cover Sol next. Press Confirm.`,
    skill: 'slip',
    expects: { type: 'play', action: { type: 'borrow', actor: 'ren', lender: 'sol' } },
  },
  {
    text: ({ exposedMultiplier }) =>
      `Cracks and x${String(exposedMultiplier)} beside a red Now badge: the pair to watch for. ` +
      "Press Cover on Sol's card.",
    expects: { type: 'play', action: { type: 'cover', target: 'sol' } },
  },
  {
    text: ({ syncFocus, syncTrace }) =>
      'White lines now join all four. That unlocks Sync: once, everyone clears a step, for ' +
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
