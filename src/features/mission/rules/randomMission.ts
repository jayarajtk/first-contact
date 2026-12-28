import { FIRST_CONTACT } from './firstContact';
import { addLink, allConnected } from './links';
import { turnsToWin } from './solveMission';
import {
  CHARACTER_IDS,
  type CharacterDef,
  type CharacterId,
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
 */
export function randomMission(
  previous: MissionDef | null,
  random: () => number = Math.random,
): MissionDef {
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    const mission = shuffled(random);
    if (isSame(mission, previous) || !hasFairStart(mission)) continue;
    const target = turnsToWin(mission);
    if (isFair(target)) return { ...mission, target };
  }
  // A known good mission is better than none.
  return { ...FIRST_CONTACT, target: turnsToWin(FIRST_CONTACT) };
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
    ada: changed('ada'),
    ren: changed('ren'),
    sol: changed('sol'),
    nils: changed('nils'),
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

function isSame(mission: MissionDef, other: MissionDef | null): boolean {
  return JSON.stringify(mission.characters) === JSON.stringify(other?.characters);
}

function pick<T>(items: readonly T[], random: () => number): T | undefined {
  return items[Math.floor(random() * items.length)];
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const left = [...items];
  return items.flatMap(() => left.splice(Math.floor(random() * left.length), 1));
}
