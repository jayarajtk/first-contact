import type { MissionDef } from '../rules/types';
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
      'You play all four people, one card each. To win, clear every step on every card. ' +
      '"Now" is the step to clear next, and "Next" lists the ones after it.',
    expects: null,
    point: 'scenes',
  },
  {
    text: () => "Ren needs Fight now, and Fight is Ren's own skill. Press Use Fight.",
    expects: { type: 'play', action: { type: 'use', actor: 'ren' } },
  },
  {
    text: ({ actionFocus, focusPerTurn }) =>
      `That used ${String(actionFocus)} of your ${String(focusPerTurn)} Focus, your moves for the turn. ` +
      'Sol needs Hack but only knows Slip. Nils knows Hack. Press Borrow Hack from Nils.',
    confirm: ({ borrowTrace }) =>
      `Borrowing has a price: trace goes up ${String(borrowTrace)}%, and Nils is exposed, ` +
      'so a strike on Nils would do double damage this turn. Press Confirm.',
    expects: { type: 'play', action: { type: 'borrow', actor: 'sol', lender: 'nils' } },
    point: 'focus',
  },
  {
    text: ({ hunterAt, lossAt, quietTrace }) =>
      `Trace is how close Meridian is. From ${String(hunterAt)}%, a hunter strikes whoever lent ` +
      `last. End a turn at ${String(lossAt)}% and you lose. ` +
      `Go quiet lowers it by ${String(quietTrace)}%.`,
    expects: null,
    point: 'trace',
  },
  {
    text: ({ strikeDamage }) =>
      `Ren's card says "Strike this turn", which would cost ${String(strikeDamage)} health. ` +
      "Anyone at 0 health loses the mission. Press Take cover on Ren's card to block it.",
    expects: { type: 'play', action: { type: 'cover', target: 'ren' } },
  },
  {
    text: () =>
      'The line above End turn always says what will happen next. ' +
      'Right now, nobody gets hurt. Press End turn.',
    expects: { type: 'endTurn' },
    point: 'forecast',
  },
  {
    text: () =>
      'Your Focus is full again. Ada needs Fight, which Ren knows. Press Borrow Fight from Ren.',
    confirm: () =>
      'Check the price first. Ren is not due a strike this turn, so lending is safe. ' +
      'Press Confirm.',
    expects: { type: 'play', action: { type: 'borrow', actor: 'ada', lender: 'ren' } },
    point: 'focus',
  },
  {
    text: () => "Sol needs Slip, which is Sol's own skill, so it adds no trace. Press Use Slip.",
    expects: { type: 'play', action: { type: 'use', actor: 'sol' } },
  },
  {
    text: () => 'Nils can clear a step alone too. Press Use Hack.',
    expects: { type: 'play', action: { type: 'use', actor: 'nils' } },
  },
  {
    text: ({ strikeDamage }) =>
      `You have no Focus left to cover Ada, who will lose ${String(strikeDamage)} health. ` +
      'That is fine: a small hit can be worth three cleared steps. Press End turn.',
    expects: { type: 'endTurn' },
    point: 'forecast',
  },
  {
    text: () =>
      'Each turn, a person can clear one step or lend their skill, not both. ' +
      "Ada needs Treat, Ada's own skill. Press Use Treat.",
    expects: { type: 'play', action: { type: 'use', actor: 'ada' } },
  },
  {
    text: () => 'Ren needs Slip, which Sol knows. Press Borrow Slip from Sol.',
    confirm: ({ strikeDamage, exposedMultiplier }) =>
      'Careful: Sol is about to be struck, and lending raises the damage to ' +
      `${String(strikeDamage * exposedMultiplier)}. You can protect Sol next. Press Confirm.`,
    expects: { type: 'play', action: { type: 'borrow', actor: 'ren', lender: 'sol' } },
  },
  {
    text: () =>
      'Sol is "Exposed" and has a "Strike this turn", the pair to watch for. ' +
      "Press Take cover on Sol's card to block all of it.",
    expects: { type: 'play', action: { type: 'cover', target: 'sol' } },
  },
  {
    text: ({ syncFocus, syncTrace }) =>
      'The purple lines now join all four, which unlocks Sync. Once per mission, everyone ' +
      `clears a step unhurt, for ${String(syncFocus)} Focus and ${String(syncTrace)}% trace.`,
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
      'Now it is up to you. Each turn: look for strikes, clear steps, and watch the trace. ' +
      'Undo takes back a move. If you forget a word, press How to play.',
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
