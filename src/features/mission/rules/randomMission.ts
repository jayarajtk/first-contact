import { CRISES_OF } from './crises';
import { FIRST_CONTACT } from './firstContact';
import { addLink, allConnected } from './links';
import { turnsToWin } from './solveMission';
import {
  CHARACTER_IDS,
  type CharacterDef,
  type CharacterId,
  type CrisisId,
  type Link,
  type MissionDef,
  type Skill,
} from './types';

/** Turns a win should take the search. Fewer is too easy, and more drags. */
const FAIR_TURNS = { min: 6, max: 8 };
/** Most tries are fair, so this many failures means that something is wrong. */
const MAX_TRIES = 20;
/** More people than this waiting for one skill leaves too little to do on the first turn. */
const MAX_SAME_START = 2;

/**
 * First Contact with its steps and strikes shuffled: always winnable, always with a way to link
 * all four, and never the mission just played. Its target is the length of a win that was found.
 * Everyone gets a crisis other than their last one, which changes the story but not the rules.
 */
export function randomMission(
  previous: MissionDef | null,
  random: () => number = Math.random,
): MissionDef {
  const story = newStory(previous, random);
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    const mission = shuffled(random);
    if (isSame(mission, previous) || !hasFairStart(mission)) continue;
    const target = turnsToWin(mission);
    if (isFair(target)) return withStory({ ...mission, target }, story);
  }
  // A known good mission is better than none.
  return withStory({ ...FIRST_CONTACT, target: turnsToWin(FIRST_CONTACT) }, story);
}

type Story = { telling: MissionDef['telling']; crises: Record<CharacterId, CrisisId> };

function newStory(previous: MissionDef | null, random: () => number): Story {
  const crisisFor = (id: CharacterId): CrisisId => {
    const last = previous?.characters[id].crisis;
    const others = CRISES_OF[id].filter((crisis) => crisis !== last);
    return pick(others, random) ?? FIRST_CONTACT.characters[id].crisis;
  };
  return {
    telling: random() < 0.5 ? 0 : 1,
    crises: {
      awa: crisisFor('awa'),
      kai: crisisFor('kai'),
      luz: crisisFor('luz'),
      emil: crisisFor('emil'),
    },
  };
}

function withStory(mission: MissionDef, { telling, crises }: Story): MissionDef {
  const { awa, kai, luz, emil } = mission.characters;
  return {
    ...mission,
    telling,
    characters: {
      awa: { ...awa, crisis: crises.awa },
      kai: { ...kai, crisis: crises.kai },
      luz: { ...luz, crisis: crises.luz },
      emil: { ...emil, crisis: crises.emil },
    },
  };
}

function shuffled(random: () => number): MissionDef {
  const base = FIRST_CONTACT.characters;
  const skills = CHARACTER_IDS.map((id) => base[id].skill);
  const lengths = shuffle(
    CHARACTER_IDS.map((id) => base[id].steps.length),
    random,
  );
  const strikes = shuffle(
    CHARACTER_IDS.map((id) => ({
      strikeEvery: base[id].strikeEvery,
      strikeOffset: base[id].strikeOffset,
    })),
    random,
  );

  const changed = (id: CharacterId): CharacterDef => {
    const index = CHARACTER_IDS.indexOf(id);
    return {
      ...base[id],
      ...strikes[index],
      steps: randomSteps(lengths[index] ?? base[id].steps.length, skills, random),
    };
  };
  const characters = {
    awa: changed('awa'),
    kai: changed('kai'),
    luz: changed('luz'),
    emil: changed('emil'),
  };
  return { ...FIRST_CONTACT, characters };
}

/** Never the same skill twice running, so that every step looks like a change. */
function randomSteps(length: number, skills: readonly Skill[], random: () => number): Skill[] {
  const steps: Skill[] = [];
  while (steps.length < length) {
    const step = pick(
      skills.filter((skill) => skill !== steps.at(-1)),
      random,
    );
    if (step !== undefined) steps.push(step);
  }
  return steps;
}

function hasFairStart(mission: MissionDef): boolean {
  return canLinkEveryone(mission) && !hasCrowdedStart(mission);
}

function isFair(turns: number | null): boolean {
  return turns !== null && turns >= FAIR_TURNS.min && turns <= FAIR_TURNS.max;
}

function hasCrowdedStart({ characters }: MissionDef): boolean {
  const first = CHARACTER_IDS.map((id) => characters[id].steps[0]);
  return first.some((skill) => first.filter((each) => each === skill).length > MAX_SAME_START);
}

/** Whether the borrows it asks for could join all four, which Sync needs. */
function canLinkEveryone({ characters }: MissionDef): boolean {
  let links: readonly Link[] = [];
  for (const actor of CHARACTER_IDS) {
    for (const lender of CHARACTER_IDS) {
      const borrows =
        lender !== actor && characters[actor].steps.includes(characters[lender].skill);
      if (borrows) links = addLink(links, actor, lender);
    }
  }
  return allConnected(links);
}

/** Whether they play the same, whatever story they tell. */
function isSame(mission: MissionDef, other: MissionDef | null): boolean {
  if (other === null) return false;
  const rulesOf = ({ characters }: MissionDef) =>
    CHARACTER_IDS.map((id) => {
      const { steps, strikeEvery, strikeOffset } = characters[id];
      return [steps, strikeEvery, strikeOffset];
    });
  return JSON.stringify(rulesOf(mission)) === JSON.stringify(rulesOf(other));
}

function pick<T>(items: readonly T[], random: () => number): T | undefined {
  return items[Math.floor(random() * items.length)];
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const left = [...items];
  return items.flatMap(() => left.splice(Math.floor(random() * left.length), 1));
}
