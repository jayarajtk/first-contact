import type { JSX } from 'react';
import { Backdrop } from '../art/Backdrop';
import { Icon } from '../art/Icon';
import { Person } from '../art/Person';
import { Hunter, Threat } from '../art/Threat';
import { FATES } from '../content/copy';
import { captureCause } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import styles from './EndingPicture.module.css';
import { LinkLines } from './LinkLines';

/** How it ended for one person. `left` is anyone not caught when somebody else was. */
type Fate = 'safe' | 'captured' | 'found' | 'left';

type EndingPictureProps = { game: GameState };

/** A finished mission in pictures: everyone safe, whoever was caught, or the hunter everywhere. */
export function EndingPicture({ game }: EndingPictureProps): JSX.Element {
  const { outcome } = game;
  if (outcome.status === 'lost' && outcome.reason === 'captured') {
    const left = CHARACTER_IDS.filter((id) => !outcome.captured.includes(id));
    return (
      <div className={styles.ending}>
        <div className={styles.row} data-size="large">
          {outcome.captured.map((id) => (
            <EndingScene key={id} game={game} id={id} fate="captured" />
          ))}
        </div>
        {left.length > 0 && (
          <div className={styles.row} data-size="small">
            {left.map((id) => (
              <EndingScene key={id} game={game} id={id} fate="left" />
            ))}
          </div>
        )}
      </div>
    );
  }

  const won = outcome.status === 'won';
  return (
    // Four equal boxes, whose chests the link lines join.
    <div className={styles.four} data-ending>
      {CHARACTER_IDS.map((id) => (
        <EndingScene key={id} game={game} id={id} fate={won ? 'safe' : 'found'} />
      ))}
      {won && <LinkLines game={game} listed={false} />}
    </div>
  );
}

type EndingSceneProps = { game: GameState; id: CharacterId; fate: Fate };

function EndingScene({ game, id, fate }: EndingSceneProps): JSX.Element {
  const { name, city, crisis, skill } = game.mission.characters[id];
  const cause = fate === 'captured' ? captureCause(game, id) : null;
  const hunted = fate === 'found' || cause?.hunter === true;

  return (
    <div className={styles.scene} data-scene={id} data-fate={fate} data-skill={skill}>
      <div aria-hidden="true" className={styles.view}>
        <Backdrop crisis={crisis} />
        {cause?.local === true && (
          <div className={styles.threat}>
            <Threat crisis={crisis} near />
          </div>
        )}
        {hunted && (
          <div className={styles.hunter}>
            <Hunter />
          </div>
        )}
        <div className={styles.person}>
          <Person id={id} skill={skill} crop="body" />
        </div>
      </div>
      <p className={styles.name}>{`${name}, ${city}`}</p>
      {fate !== 'left' && (
        <p className={styles.fate}>
          <Icon name={fate === 'safe' ? 'tick' : 'burst'} />
          {FATES[fate]}
        </p>
      )}
    </div>
  );
}
