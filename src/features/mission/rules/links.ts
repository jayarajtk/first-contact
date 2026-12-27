import { CHARACTER_IDS, type CharacterId, type Link } from './types';

/** Returns the links with the pair added, or unchanged if the pair is already linked. */
export function addLink(links: readonly Link[], a: CharacterId, b: CharacterId): readonly Link[] {
  const pair: Link = CHARACTER_IDS.indexOf(a) < CHARACTER_IDS.indexOf(b) ? [a, b] : [b, a];
  const linked = links.some(([first, second]) => first === pair[0] && second === pair[1]);
  return linked ? links : [...links, pair];
}

/** The connected groups of characters. Members and groups are in `CHARACTER_IDS` order. */
export function linkGroups(links: readonly Link[]): CharacterId[][] {
  const grouped = new Set<CharacterId>();
  return CHARACTER_IDS.flatMap((start) => {
    if (grouped.has(start)) return [];
    const reached = new Set<CharacterId>([start]);
    // A Set visits members added during iteration, so this walks the whole group.
    for (const id of reached) {
      grouped.add(id);
      for (const [a, b] of links) {
        if (a === id) reached.add(b);
        if (b === id) reached.add(a);
      }
    }
    return [CHARACTER_IDS.filter((id) => reached.has(id))];
  });
}

/** Whether the links join all the characters into one network. */
export function allConnected(links: readonly Link[]): boolean {
  return linkGroups(links).length === 1;
}
