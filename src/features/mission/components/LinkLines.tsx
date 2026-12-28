import type { JSX } from 'react';
import { linkDescription } from '../content/copy';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import type { Beam } from './effects';
import styles from './LinkLines.module.css';

/** The corners of the SVG, which the stylesheet lays exactly over the four scenes' nodes. */
const NODES: Record<CharacterId, { x: string; y: string }> = {
  awa: { x: '0%', y: '0%' },
  kai: { x: '100%', y: '0%' },
  luz: { x: '0%', y: '100%' },
  emil: { x: '100%', y: '100%' },
};

type LinkLinesProps = {
  game: GameState;
  /** Whether to list the links as text too, for where nothing else does. */
  listed?: boolean;
  /** A skill being lent, or about to be. */
  beam?: (Beam & { preview?: boolean }) | null;
  /** Whether everyone has just synced. */
  syncing?: boolean;
};

/** A node in each of four equal boxes and a line for each link. */
export function LinkLines({
  game,
  listed = true,
  beam = null,
  syncing = false,
}: LinkLinesProps): JSX.Element {
  const { links, mission } = game;
  const drawLines = (className: string | undefined) =>
    links.map(([a, b]) => (
      <line
        key={`${a}-${b}`}
        className={className}
        // The summary draws them all as it opens. On the board only a new loan draws its line.
        data-drawing-in={!listed || (beam !== null && joins(beam, a, b))}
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
        {syncing && drawLines(styles.flare)}
        {beam !== null && (
          <line
            // Confirming a preview is a new line, so that it is seen to fire.
            key={`${beam.from}-${beam.to}-${String(beam.preview)}`}
            className={styles.beam}
            data-skill={beam.skill}
            data-preview={beam.preview ?? false}
            x1={NODES[beam.from].x}
            y1={NODES[beam.from].y}
            x2={NODES[beam.to].x}
            y2={NODES[beam.to].y}
            {...(beam.preview !== true && { pathLength: 1 })}
          />
        )}
        {CHARACTER_IDS.filter((id) => links.some((link) => link.includes(id))).map((id) => (
          <circle
            key={id}
            className={styles.node}
            cx={NODES[id].x}
            cy={NODES[id].y}
            r={6}
            data-skill={mission.characters[id].skill}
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

function joins({ from, to }: Beam, a: CharacterId, b: CharacterId): boolean {
  return (from === a && to === b) || (from === b && to === a);
}
