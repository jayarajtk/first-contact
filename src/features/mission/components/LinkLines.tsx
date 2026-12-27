import type { JSX } from 'react';
import type { CharacterId, GameState } from '../rules/types';
import styles from './LinkLines.module.css';

/** Scene centres in the two-column grid, in the order the scenes are laid out. */
const CENTRES: Record<CharacterId, { x: string; y: string }> = {
  ada: { x: '25%', y: '25%' },
  ren: { x: '75%', y: '25%' },
  sol: { x: '25%', y: '75%' },
  nils: { x: '75%', y: '75%' },
};

/** Lines between linked scenes, with the same facts as text for those who cannot see them. */
export function LinkLines({ game }: { game: GameState }): JSX.Element | null {
  const { links, mission } = game;
  if (links.length === 0) return null;

  return (
    <>
      <svg aria-hidden="true" className={styles.lines}>
        {links.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            className={styles.line}
            x1={CENTRES[a].x}
            y1={CENTRES[a].y}
            x2={CENTRES[b].x}
            y2={CENTRES[b].y}
            pathLength={1}
          />
        ))}
      </svg>
      <ul aria-label="Links" className="visually-hidden">
        {links.map(([a, b]) => (
          <li key={`${a}-${b}`}>
            {`${mission.characters[a].name} and ${mission.characters[b].name} are linked`}
          </li>
        ))}
      </ul>
    </>
  );
}
