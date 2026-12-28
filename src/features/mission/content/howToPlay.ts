import type { IconName } from '../art/Icon';
import { skillName } from '../rules/applyAction';
import { CHARACTER_IDS, type MissionDef, type Skill } from '../rules/types';

const COLOURS: Record<Skill, string> = {
  fight: 'orange',
  treat: 'light blue',
  slip: 'purple',
  hack: 'yellow',
};

export type HelpSection = {
  title: string;
  /** Plain sentences, before any terms. */
  text?: string[];
  terms?: { term: string; meaning: string; sign?: Skill | IconName }[];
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
        'Missions after the tutorial have a target. Winning within that many turns earns three stars, and being a little slower earns two. Any other win earns one. Going past the target never loses the mission.',
      ],
    },
    {
      title: 'Skills',
      text: ['The big symbol on a card is the skill needed now. Small ones come after it.'],
      terms: CHARACTER_IDS.map((id) => {
        const { name, skill } = mission.characters[id];
        return { term: skillName(skill), meaning: `${name}, in ${COLOURS[skill]}.`, sign: skill };
      }),
    },
    {
      title: 'Each turn',
      text: [
        `Look for strikes, then spend your ${String(mission.focusPerTurn)} Focus. The line above End turn says what will happen when you end it.`,
        'Each person can clear one step or lend their skill, not both. Someone who did either can still take cover.',
        'People shake when a strike is due this turn, and crouch when it would take the last of their health.',
        'If you stop for a while, the game picks out a good move. You do not have to take it.',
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
          sign: 'shield',
          meaning: `Blocks all damage to that person this turn. Costs ${cost}.`,
        },
        {
          term: 'Go quiet',
          sign: 'quiet',
          meaning: `Lowers trace by ${percent(mission.quietTrace)}. Costs ${cost}. Use it to borrow more without the hunter coming, or before trace ends the mission.`,
        },
        {
          term: 'Sync',
          sign: 'sync',
          meaning: `Clears a step for everyone and blocks all damage this turn. Costs ${String(mission.syncFocus)} Focus and adds ${percent(mission.syncTrace)} trace. Works once, after borrowing has linked all four. Best when several people are stuck or about to be struck.`,
        },
        { term: 'Undo', sign: 'undo', meaning: 'Takes back your last move this turn. Free.' },
        {
          term: 'End turn',
          sign: 'endTurn',
          meaning: 'Strikes land, then you get new Focus. Free.',
        },
      ],
    },
    {
      title: 'Signs on the screen',
      terms: [
        { term: 'Focus', meaning: 'Your moves left this turn, one for each white dot.' },
        {
          term: 'Trace',
          sign: 'eye',
          meaning: `How close Meridian is to finding you. From ${percent(mission.hunterAt)}, a hunter strikes whoever lent last.`,
        },
        { term: 'Hearts', sign: 'heart', meaning: "A person's health." },
        {
          term: 'Now',
          sign: 'burst',
          meaning: `That person loses ${damage} health when you end the turn, unless they are in cover.`,
        },
        {
          term: 'Hunter strike',
          meaning: 'A dark figure stands by the person the hunter will hit this turn.',
        },
        {
          term: 'Exposed',
          meaning: `Cracks and x${String(mission.exposedMultiplier)}: they lent a skill, so damage to them this turn is multiplied by ${String(mission.exposedMultiplier)}.`,
        },
        {
          term: 'Clear',
          sign: 'tick',
          meaning: 'All their steps are done. Only the hunter can hurt them now.',
        },
        {
          term: 'White lines',
          meaning:
            'Who has shared a skill with whom. Narrow windows leave them out: see the ring by Sync.',
        },
      ],
    },
  ];
}
