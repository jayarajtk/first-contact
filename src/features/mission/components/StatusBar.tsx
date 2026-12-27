import type { JSX } from 'react';
import { linkGroups } from '../rules/links';
import type { CharacterId, GameState } from '../rules/types';
import styles from './StatusBar.module.css';

export function StatusBar({ game }: { game: GameState }): JSX.Element {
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
      <p>{`Sync: ${syncProgress(game)}`}</p>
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
  return `${names(others.flat())} not yet linked to ${names(network)}`;
}
