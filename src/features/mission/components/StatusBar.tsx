import type { JSX } from 'react';
import { Icon } from '../art/Icon';
import { Person } from '../art/Person';
import { syncNeedsFocus, traceMarks } from '../content/copy';
import type { Point } from '../content/tutorial';
import { linkGroups } from '../rules/links';
import type { CharacterId, GameState } from '../rules/types';
import styles from './StatusBar.module.css';

type StatusBarProps = {
  game: GameState;
  /** The part the tutorial is talking about. */
  point?: Point | undefined;
  /** The trace after the borrow being previewed, or `null`. */
  previewTrace?: number | null;
  /** Which move went quiet, if the last one did, so that each is seen. */
  quietMove?: number | null;
};

export function StatusBar(props: StatusBarProps): JSX.Element {
  const { game, point, previewTrace = null, quietMove = null } = props;
  const { turn, focus, trace, links, mission } = game;
  const playing = game.outcome.status === 'playing';
  const along = (value: number) => `${String(Math.min(100, (value / mission.lossAt) * 100))}%`;

  return (
    <div className={styles.bar}>
      <p className={styles.turn}>Turn {turn}</p>
      {playing && (
        <div className={styles.part} data-pointed={point === 'focus'}>
          <p className="visually-hidden">
            Focus {focus} of {mission.focusPerTurn}
          </p>
          <span aria-hidden="true">Focus</span>
          <span aria-hidden="true" className={styles.dots}>
            {Array.from({ length: mission.focusPerTurn }, (_, dot) => (
              <span key={dot} className={styles.dot} data-lit={dot < focus} />
            ))}
          </span>
        </div>
      )}
      <div className={styles.part} data-pointed={point === 'trace'}>
        <p>Trace {trace}%</p>
        <p className="visually-hidden">{traceMarks(mission)}</p>
        <span aria-hidden="true" className={styles.track}>
          {previewTrace !== null && (
            <span
              data-part="preview"
              className={styles.preview}
              style={{ width: along(previewTrace) }}
            />
          )}
          <span data-part="fill" className={styles.fill} style={{ width: along(trace) }} />
          {/* The hunter's eye, which opens at the trace that brings them. */}
          <span
            key={quietMove}
            className={styles.mark}
            data-blink={quietMove !== null}
            style={{ left: along(mission.hunterAt) }}
          >
            <Icon name={trace >= mission.hunterAt ? 'eye' : 'eyeClosed'} />
          </span>
        </span>
      </div>
      {playing && (
        <div className={styles.part} data-pointed={point === 'sync'}>
          <p className="visually-hidden">{`Sync: ${syncProgress(game)}`}</p>
          <span aria-hidden="true">Sync</span>
          <span aria-hidden="true" className={styles.groups} data-used={game.syncUsed}>
            {bySize(linkGroups(links)).map((group) => (
              <span key={group.join('-')} data-group={group.length} className={styles.group}>
                {group.map((id) => (
                  <Person key={id} id={id} skill={mission.characters[id].skill} crop="face" />
                ))}
              </span>
            ))}
            {game.syncUsed && <Icon name="tick" />}
          </span>
        </div>
      )}
    </div>
  );
}

/** The largest group is the network the others still have to join; ties keep their order. */
function bySize(groups: CharacterId[][]): CharacterId[][] {
  return groups.sort((a, b) => b.length - a.length);
}

function syncProgress(game: GameState): string {
  if (game.syncUsed) return 'already used';

  const [network = [], ...others] = bySize(linkGroups(game.links));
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
