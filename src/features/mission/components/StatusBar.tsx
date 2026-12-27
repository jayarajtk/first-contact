import type { JSX } from 'react';
import { linkGroups } from '../rules/links';
import type { CharacterId, GameState } from '../rules/types';
import styles from './StatusBar.module.css';

type StatusBarProps = {
  game: GameState;
  /** Replaces the sync progress once the mission is over. */
  outcome: string | null;
};

export function StatusBar({ game, outcome }: StatusBarProps): JSX.Element {
  const { turn, focus, trace, mission } = game;

  return (
    <div className={styles.bar}>
      <p className={styles.turn}>Turn {turn}</p>
      <p>
        Focus {focus} of {mission.focusPerTurn}
      </p>
      <p className={styles.trace}>
        <span>Trace {trace}%</span>
        <span aria-hidden="true" className={styles.track}>
          <span
            className={styles.fill}
            style={{ width: `${String(Math.min(100, (trace / mission.lossAt) * 100))}%` }}
          />
        </span>
      </p>
      {outcome === null ? (
        <p className={styles.line}>{`Sync: ${syncProgress(game)}`}</p>
      ) : (
        <p className={`${styles.line ?? ''} ${styles.outcome ?? ''}`}>{outcome}</p>
      )}
    </div>
  );
}

function syncProgress(game: GameState): string {
  if (game.syncUsed) return 'already used';

  // The largest group is the network the others still have to join; ties go to the first.
  const [network = [], ...others] = linkGroups(game.links).sort((a, b) => b.length - a.length);
  if (others.length === 0) return 'ready';
  if (network.length === 1) return 'no one is linked yet';

  const names = (ids: CharacterId[]) =>
    new Intl.ListFormat('en').format(ids.map((id) => game.mission.characters[id].name));
  // With more than two groups, "not yet linked to" would wrongly suggest the others are linked.
  if (others.length > 1) {
    return `${names(network)} linked. ${names(others.flat())} still on their own.`;
  }
  return `${names(others.flat())} not yet linked to ${names(network)}`;
}
