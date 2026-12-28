import { skillName } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import type { CharacterId, GameState, Skill } from '../rules/types';
import type { SessionAction } from '../session/sessionReducer';

/** A part of the screen that can stay lit while the rest is dark. */
export type Light =
  | 'focus'
  | 'trace'
  | 'sync'
  | 'forecast'
  | 'help'
  | `${CharacterId}.${'skill' | 'badge' | 'hearts' | 'person'}`;

type Words = (game: GameState) => string;

/** Something lit and numbered on screen, and what it means. */
type Notice = { light: Light; text: Words };

type Lesson = {
  /** For a move, why it beats the others. Otherwise, what just happened. */
  why: Words;
  /** At most two, or none of them stands out. */
  notices: readonly Notice[];
};

export type TutorialStep =
  | (Lesson & { expects: null; title: string })
  | (Lesson & {
      /** The one move that finishes the step. */
      expects: SessionAction;
      /** Said instead while the borrow this step asks for is being previewed. */
      confirm?: Lesson;
    });

/** What the player has to press next for a move. On a phone, a scene may need a tap first. */
export type Stage = 'tap' | 'tray' | 'card' | 'confirm';

/** Why every other button does nothing. */
export const LOCKED = 'Not part of this tutorial step.';

const percent = (value: number) => `${String(value)}%`;
const damage = (value: number) => `${String(value)} damage`;
const own = (actor: CharacterId): SessionAction => ({
  type: 'play',
  action: { type: 'use', actor },
});
const borrow = (actor: CharacterId, lender: CharacterId): SessionAction => ({
  type: 'play',
  action: { type: 'borrow', actor, lender },
});
const cover = (target: CharacterId): SessionAction => ({
  type: 'play',
  action: { type: 'cover', target },
});
const QUIET: SessionAction = { type: 'play', action: { type: 'quiet' } };
const SYNC: SessionAction = { type: 'play', action: { type: 'sync' } };
const END_TURN: SessionAction = { type: 'endTurn' };

/**
 * The first five turns of the worked example, which leave a mission that can be won on turn 7. The
 * moves and most of the reasons only fit First Contact, so changing that mission means checking
 * these.
 */
export const TUTORIAL: readonly TutorialStep[] = [
  // Turn 1
  {
    expects: null,
    title: 'You play all four people',
    why: () => 'Each one is in trouble. Clear every symbol in all four scenes and they get out.',
    notices: [
      {
        light: 'awa.skill',
        text: () => 'The big symbol is the skill needed now. Small ones come next.',
      },
      { light: 'awa.hearts', text: () => 'Health. If anyone runs out, you lose.' },
    ],
  },
  {
    expects: own('kai'),
    why: () => 'Kai can do this alone. Using your own skill has no side effects.',
    notices: [
      { light: 'kai.skill', text: () => 'Orange means Fight, and Kai is orange.' },
      { light: 'kai.badge', text: () => 'Now: Kai is struck when this turn ends.' },
    ],
  },
  {
    expects: null,
    title: 'One symbol cleared',
    why: () => 'But the strike on Kai is still coming. Clearing a symbol does not stop it.',
    notices: [
      { light: 'kai.skill', text: () => 'The next symbol moved up: Slip.' },
      {
        light: 'focus',
        text: ({ mission }) =>
          `That move cost ${String(mission.actionFocus)} Focus. You get ` +
          `${String(mission.focusPerTurn)} every turn.`,
      },
    ],
  },
  {
    expects: borrow('luz', 'emil'),
    why: () => 'Luz cannot Hack, but Emil can. Anyone can borrow a skill from anyone.',
    notices: [
      { light: 'luz.skill', text: () => 'Yellow means Hack.' },
      { light: 'emil.person', text: () => 'Emil is yellow, and in no danger this turn.' },
    ],
    confirm: {
      why: () => 'This is the price of a loan. Nothing happens until you confirm.',
      notices: [
        {
          light: 'trace',
          text: ({ mission }) => `Trace goes up by ${percent(mission.borrowTrace)}.`,
        },
        { light: 'emil.person', text: () => 'Emil cracks: damage to Emil doubles this turn.' },
      ],
    },
  },
  {
    expects: null,
    title: 'Borrowing leaves a trail',
    why: () => 'It is quick, but it helps the hunter find you.',
    notices: [
      {
        light: 'trace',
        text: ({ mission }) =>
          `At ${percent(mission.hunterAt)} the hunter comes. End a turn at ` +
          `${percent(mission.lossAt)} and you lose.`,
      },
      { light: 'sync', text: () => 'Luz and Emil are now linked. Link all four for a big move.' },
    ],
  },
  {
    expects: cover('kai'),
    why: ({ focus }) => `You have ${String(focus)} Focus left, and only Kai is about to be struck.`,
    notices: [
      { light: 'kai.badge', text: () => 'Look for a red Now first, every turn.' },
      { light: 'forecast', text: () => 'What ending the turn would do.' },
    ],
  },
  {
    expects: END_TURN,
    why: () => 'Your Focus is spent and everyone is safe, so there is nothing left to do.',
    notices: [
      { light: 'kai.badge', text: () => 'Cover blocks all damage to Kai until the turn ends.' },
      { light: 'forecast', text: () => 'It now says nobody is hurt.' },
    ],
  },
  // Turn 2
  {
    expects: null,
    title: 'A new turn',
    why: () => 'Start every turn the same way: see who is in danger, then plan.',
    notices: [
      { light: 'focus', text: () => 'Your Focus is back.' },
      { light: 'awa.badge', text: () => 'Strikes come one turn closer. Now it is Awa.' },
    ],
  },
  {
    expects: borrow('awa', 'kai'),
    why: () => 'Lend from someone who is safe, and the doubled damage never happens.',
    notices: [
      { light: 'awa.skill', text: () => 'Orange again: Awa needs Fight from Kai.' },
      { light: 'kai.badge', text: () => 'No strike on Kai this turn.' },
    ],
    confirm: {
      why: () => 'The price is fair: one symbol for some trace.',
      notices: [
        { light: 'trace', text: () => 'Still well short of the eye.' },
        { light: 'kai.person', text: () => 'The cracks are gone when the turn ends.' },
      ],
    },
  },
  {
    expects: own('luz'),
    why: () => "It is Luz's own skill, so it adds no trace. Look for these first.",
    notices: [{ light: 'luz.skill', text: () => 'Purple means Slip, and Luz is purple.' }],
  },
  {
    expects: own('emil'),
    why: () => 'In one turn, each person can clear a symbol or lend, not both. Emil is still free.',
    notices: [
      { light: 'emil.skill', text: () => "Yellow: Hack, Emil's own skill." },
      { light: 'focus', text: () => 'This spends your last Focus, so Awa gets no cover.' },
    ],
  },
  {
    expects: END_TURN,
    why: () => 'You cleared three symbols instead of covering Awa. That is worth one heart.',
    notices: [
      {
        light: 'forecast',
        text: ({ mission }) => `Awa takes ${damage(mission.strikeDamage)}.`,
      },
      { light: 'awa.hearts', text: () => 'Awa can afford it. With one heart left, never do this.' },
    ],
  },
  // Turn 3
  {
    expects: null,
    title: 'Two people in danger',
    why: () => 'You will not always be able to protect everyone. Choose who matters most.',
    notices: [
      { light: 'awa.hearts', text: () => 'Lost hearts do not come back.' },
      { light: 'luz.badge', text: () => 'Luz and Kai are both struck this turn.' },
    ],
  },
  {
    expects: own('awa'),
    why: () => "Awa's own skill again: progress with no trace.",
    notices: [{ light: 'awa.skill', text: () => 'Light blue means Treat, and Awa is light blue.' }],
  },
  {
    expects: borrow('kai', 'luz'),
    why: () => 'This loan joins your two pairs into one group of four.',
    notices: [
      { light: 'kai.skill', text: () => 'Purple: Kai needs Slip from Luz.' },
      { light: 'sync', text: () => 'Two pairs so far. One more link joins them.' },
    ],
    confirm: {
      why: () => 'This one is risky, but you have the Focus to cover Luz next.',
      notices: [
        {
          light: 'luz.person',
          text: ({ mission }) =>
            'Luz is about to be struck. Doubled, that is ' +
            `${damage(mission.strikeDamage * mission.exposedMultiplier)}.`,
        },
      ],
    },
  },
  {
    expects: cover('luz'),
    why: () => 'Cover stops doubled damage too, so it does more good on Luz than on Kai.',
    notices: [
      { light: 'luz.person', text: () => 'Cracks: Luz lent, so damage doubles.' },
      { light: 'luz.badge', text: () => 'And a red Now. Always act when you see both.' },
    ],
  },
  {
    expects: null,
    title: 'All four are linked',
    why: () =>
      'That unlocks Sync. Once in a mission, everyone clears a symbol and nobody is hurt that turn.',
    notices: [{ light: 'sync', text: () => 'One ring now joins all four faces.' }],
  },
  {
    expects: END_TURN,
    why: ({ mission }) =>
      `Sync needs ${String(mission.syncFocus)} Focus at once, so it has to wait for a new turn.`,
    notices: [
      { light: 'focus', text: () => 'You have none left.' },
      { light: 'forecast', text: () => 'Kai takes a small hit. Luz is safe.' },
    ],
  },
  // Turn 4
  {
    expects: SYNC,
    why: () => 'Four symbols for one move, and it stops both strikes. This is the moment for it.',
    notices: [
      { light: 'awa.badge', text: () => 'Awa and Emil are both struck this turn.' },
      {
        light: 'trace',
        text: ({ mission }) => `The price: ${percent(mission.syncTrace)} more trace.`,
      },
    ],
  },
  {
    expects: null,
    title: 'Everyone moved at once',
    why: () => 'Awa and Luz have no symbols left. But you made a lot of noise.',
    notices: [
      {
        light: 'trace',
        text: ({ mission }) => `Past ${percent(mission.hunterAt)}: the eye is open.`,
      },
      { light: 'forecast', text: () => "The hunter goes to the last lender's city: Luz's." },
    ],
  },
  {
    expects: END_TURN,
    why: () => 'Sync used all your Focus, and it protects everyone until the turn ends.',
    notices: [{ light: 'forecast', text: () => 'Nobody is hurt, but the hunter is on the way.' }],
  },
  // Turn 5
  {
    expects: null,
    title: 'The hunter has found Luz',
    why: () => 'The hunter strikes every turn, even at someone with no symbols left.',
    notices: [
      { light: 'luz.badge', text: () => 'Now, and again next turn, until the hunter leaves.' },
      {
        light: 'trace',
        text: ({ mission }) => `Get this under ${percent(mission.hunterAt)} to shake them off.`,
      },
    ],
  },
  {
    expects: QUIET,
    why: () => 'Covering Luz helps for one turn. Lowering the trace gets rid of the hunter.',
    notices: [
      {
        light: 'trace',
        text: ({ mission }) => `Each Go quiet takes off ${percent(mission.quietTrace)}.`,
      },
    ],
  },
  {
    expects: QUIET,
    why: ({ mission }) => `Not enough yet. Once more brings it under ${percent(mission.hunterAt)}.`,
    notices: [
      { light: 'trace', text: ({ trace }) => `Now ${percent(trace)}. The eye is still open.` },
      { light: 'luz.badge', text: () => 'So Luz is still in danger.' },
    ],
  },
  {
    expects: null,
    title: 'The hunter lost you',
    why: () =>
      'Go quiet is worth its Focus when it keeps you under the eye, or gets you back there.',
    notices: [
      { light: 'trace', text: () => 'The eye is closed.' },
      { light: 'luz.person', text: () => 'Luz is safe, and has nothing left to clear.' },
    ],
  },
  {
    expects: own('kai'),
    why: () => 'Clearing the last symbol gets Kai out, and that does stop the strike.',
    notices: [
      { light: 'kai.skill', text: () => "Kai's last symbol, and Kai's own skill: Fight." },
      { light: 'kai.badge', text: () => 'Kai would be struck this turn.' },
    ],
  },
  {
    expects: END_TURN,
    why: () => 'Kai is out, and no Focus is left.',
    notices: [
      { light: 'kai.skill', text: () => 'A tick: nothing left to clear.' },
      { light: 'forecast', text: () => 'Nobody is hurt.' },
    ],
  },
  // Turn 6
  {
    expects: null,
    title: 'Now you finish it',
    why: () =>
      'Only Emil is left. Borrowing now would bring the hunter to the lender, so go quiet first or cover them.',
    notices: [
      { light: 'emil.skill', text: () => 'Treat, then Hack. Awa can lend Treat.' },
      { light: 'help', text: () => 'Stuck? How to play explains every sign.' },
    ],
  },
];

/** What a card says, with its numbers filled in. */
export type Card = {
  title: string;
  why: string;
  notices: { light: Light; text: string }[];
};

export function cardFor(step: TutorialStep, game: GameState, stage: Stage): Card {
  const { why, notices } =
    step.expects !== null && stage === 'confirm' && step.confirm !== undefined
      ? step.confirm
      : step;
  return {
    title: step.expects === null ? step.title : instruction(step.expects, game, stage),
    why: why(game),
    notices: notices.map(({ light, text }) => ({ light, text: text(game) })),
  };
}

/** What to press, by the words on the button. */
function instruction(expects: SessionAction, game: GameState, stage: Stage): string {
  if (stage === 'confirm') return 'Press Confirm';
  if (expects.type !== 'play') return 'Press End turn';
  const { action } = expects;
  if (action.type === 'quiet') return 'Press Go quiet';
  if (action.type === 'sync') return 'Press Sync';

  const id = action.type === 'cover' ? action.target : action.actor;
  const { name } = game.mission.characters[id];
  if (stage === 'tap') return `Tap ${name}'s scene`;
  const word = action.type === 'cover' ? 'Cover' : wordOf(currentStep(game, id));
  if (stage === 'card') return `Press ${word} on ${name}'s card`;
  const verb = { use: 'Use ', borrow: 'Borrow ', cover: '' }[action.type];
  return `Press ${verb}${word} for ${name}`;
}

const wordOf = (skill: Skill | null): string => (skill === null ? '' : skillName(skill));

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
