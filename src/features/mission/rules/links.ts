import { CHARACTER_IDS, type CharacterId, type Link } from './types';

/** Returns the links with the pair added, or unchanged if the pair is already linked. */
export function addLink(links: readonly Link[], a: CharacterId, b: CharacterId): readonly Link[] {
  const pair: Link = CHARACTER_IDS.indexOf(a) < CHARACTER_IDS.indexOf(b) ? [a, b] : [b, a];
  const linked = links.some(([first, second]) => first === pair[0] && second === pair[1]);
  return linked ? links : [...links, pair];
}

/** Whether the links join all the characters into one network. */
export function allConnected(links: readonly Link[]): boolean {
  const reached = new Set<CharacterId>([CHARACTER_IDS[0]]);
  // A Set visits members added during iteration, so this walks the whole network.
  for (const id of reached) {
    for (const [a, b] of links) {
      if (a === id) reached.add(b);
      if (b === id) reached.add(a);
    }
  }
  return reached.size === CHARACTER_IDS.length;
}
