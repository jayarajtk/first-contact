import type { JSX } from 'react';
import { linkDescription } from '../content/copy';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import styles from './LinkLines.module.css';

/** The corners of the SVG, which the stylesheet lays exactly over the four scenes' nodes. */
const NODES: Record<CharacterId, { x: string; y: string }> = {
  ada: { x: '0%', y: '0%' },
  ren: { x: '100%', y: '0%' },
  sol: { x: '0%', y: '100%' },
  nils: { x: '100%', y: '100%' },
};

type LinkLinesProps = {
  game: GameState;
  /** Whether to list the links as text too, for where nothing else does. */
  listed?: boolean;
};

/** A node in each of four equal boxes and a line for each link. */
export function LinkLines({ game, listed = true }: LinkLinesProps): JSX.Element {
  const { links, mission, syncedThisTurn } = game;
  const drawLines = (className: string | undefined) =>
    links.map(([a, b]) => (
      <line
        key={`${a}-${b}`}
        className={className}
        x1={NODES[a].x}
        y1={NODES[a].y}
        x2={NODES[b].x}
        y2={NODES[b].y}
        pathLength={1}
      />
    ));

  return (
    <>
      <svg aria-hidden="true" className={styles.lines}>
        {drawLines(styles.line)}
        {/* A second, bright set that fades away: the links flare when everyone syncs. */}
        {syncedThisTurn && drawLines(styles.flare)}
        {CHARACTER_IDS.map((id) => (
          <circle
            key={id}
            className={styles.node}
            cx={NODES[id].x}
            cy={NODES[id].y}
            r={6}
            data-skill={mission.characters[id].skill}
            data-linked={links.some((link) => link.includes(id))}
          />
        ))}
      </svg>
      {listed && links.length > 0 && (
        <ul aria-label="Links" className={styles.list}>
          {links.map(([a, b]) => (
            <li key={`${a}-${b}`}>
              {linkDescription(mission.characters[a].name, mission.characters[b].name)}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
