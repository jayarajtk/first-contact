import type { JSX } from 'react';
import { syncNeedsFocus, traceMarks } from '../content/copy';
import { linkGroups } from '../rules/links';
import type { CharacterId, GameState } from '../rules/types';
import styles from './StatusBar.module.css';

export function StatusBar({ game }: { game: GameState }): JSX.Element {
  const { turn, focus, trace, mission } = game;
  const playing = game.outcome.status === 'playing';

  return (
    <div className={styles.bar}>
      <p className={styles.turn}>Turn {turn}</p>
      {playing && (
        <p>
          Focus {focus} of {mission.focusPerTurn}
        </p>
      )}
      <p className={styles.trace}>
        <span>Trace {trace}%</span>
        <span aria-hidden="true" className={styles.track}>
          <span
            className={styles.fill}
            style={{ width: `${String(Math.min(100, (trace / mission.lossAt) * 100))}%` }}
          />
          {/* The end of the track is the other mark: the trace that loses the mission. */}
          <span
            className={styles.mark}
            style={{ left: `${String((mission.hunterAt / mission.lossAt) * 100)}%` }}
          />
        </span>
        <span className={styles.marks}>{traceMarks(mission)}</span>
      </p>
      {playing && <p className={styles.line}>{`Sync: ${syncProgress(game)}`}</p>}
    </div>
  );
}

function syncProgress(game: GameState): string {
  if (game.syncUsed) return 'already used';

  // The largest group is the network the others still have to join; ties go to the first.
  const [network = [], ...others] = linkGroups(game.links).sort((a, b) => b.length - a.length);
  if (others.length === 0) {
    const { syncFocus } = game.mission;
    if (game.focus >= syncFocus) return 'ready';
    return syncNeedsFocus(syncFocus);
  }
  if (network.length === 1) return 'no one is linked yet';

  const names = (ids: CharacterId[]) =>
    new Intl.ListFormat('en').format(ids.map((id) => game.mission.characters[id].name));
  // With more than two groups, "not yet linked to" would wrongly suggest the others are linked.
  if (others.length > 1) {
    return `${names(network)} linked. ${names(others.flat())} still on their own.`;
  }
  return `${names(others.flat())} not yet linked to ${names(network)}`;
}
