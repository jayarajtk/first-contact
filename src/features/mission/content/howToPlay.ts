import type { MissionDef } from '../rules/types';

export type HelpSection = {
  title: string;
  /** Plain sentences, before any terms. */
  text?: string[];
  terms?: { term: string; meaning: string }[];
};

/** The reference behind the How to play button. Every number comes from the mission. */
export function howToPlay(mission: MissionDef): HelpSection[] {
  const percent = (value: number) => `${String(value)}%`;
  const damage = String(mission.strikeDamage);
  const cost = `${String(mission.actionFocus)} Focus`;
  return [
    {
      title: 'Goal',
      text: [
        'You play all four people. Win by clearing every step on every card.',
        `You lose if anyone reaches 0 health, or if you end a turn with trace at ${percent(mission.lossAt)} or more.`,
      ],
    },
    {
      title: 'Each turn',
      text: [
        `Look for strikes, then spend your ${String(mission.focusPerTurn)} Focus. The line above End turn says what will happen when you end it.`,
        'Each person can clear one step or lend their skill, not both. Someone who did either can still take cover.',
      ],
    },
    {
      title: 'Buttons',
      terms: [
        { term: 'Use', meaning: `Clears a step with the person's own skill. Costs ${cost}.` },
        {
          term: 'Borrow',
          meaning: `Clears a step with someone else's skill. Costs ${cost}, adds ${percent(mission.borrowTrace)} trace and leaves the lender exposed.`,
        },
        {
          term: 'Take cover',
          meaning: `Blocks all damage to that person this turn. Costs ${cost}.`,
        },
        {
          term: 'Go quiet',
          meaning: `Lowers trace by ${percent(mission.quietTrace)}. Costs ${cost}.`,
        },
        {
          term: 'Sync',
          meaning: `Clears a step for everyone and blocks all damage this turn. Costs ${String(mission.syncFocus)} Focus and adds ${percent(mission.syncTrace)} trace. Works once, after borrowing has linked all four.`,
        },
        { term: 'Undo', meaning: 'Takes back your last move this turn. Free.' },
        { term: 'End turn', meaning: 'Strikes land, then you get new Focus. Free.' },
      ],
    },
    {
      title: 'Words on the screen',
      terms: [
        { term: 'Focus', meaning: 'Your moves left this turn.' },
        {
          term: 'Trace',
          meaning: `How close Meridian is to finding you. From ${percent(mission.hunterAt)}, a hunter strikes whoever lent last.`,
        },
        { term: 'Now and Next', meaning: 'The step to clear now, then the ones after it.' },
        {
          term: 'Strike this turn',
          meaning: `That person loses ${damage} health when you end the turn, unless they are in cover.`,
        },
        { term: 'Hunter strike', meaning: 'The hunter will hit that person this turn.' },
        {
          term: 'Exposed',
          meaning: `They lent a skill, so any damage this turn is multiplied by ${String(mission.exposedMultiplier)}.`,
        },
        { term: 'Clear', meaning: 'All their steps are done. Only the hunter can hurt them now.' },
        { term: 'Purple lines', meaning: 'Who has shared a skill with whom.' },
      ],
    },
  ];
}
