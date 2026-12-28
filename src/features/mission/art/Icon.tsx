import type { JSX } from 'react';
import styles from './Icon.module.css';

export type IconName =
  | 'shield'
  | 'tick'
  | 'burst'
  | 'heart'
  | 'eye'
  | 'eyeClosed'
  | 'undo'
  | 'endTurn'
  | 'quiet'
  | 'sync'
  | 'arrow'
  | 'star'
  | 'starEmpty'
  | 'play'
  | 'learn'
  | 'skip'
  | 'cross'
  | 'help'
  | 'motion'
  | 'still'
  | 'again'
  | 'shuffle';

const PATHS: Record<IconName, JSX.Element> = {
  shield: <path d="M12 2l8 3v6c0 5.5-3.5 9-8 11-4.5-2-8-5.5-8-11V5z" className={styles.solid} />,
  tick: <path d="M4 12.5l5.5 5.5L20 7" />,
  burst: (
    <path
      d="M12 0l2.6 5.4L20 3l-1.2 5.8L24 12l-5.2 3.2L20 21l-5.4-2.4L12 24l-2.6-5.4L4 21l1.2-5.8L0 12l5.2-3.2L4 3l5.4 2.4z"
      className={styles.solid}
    />
  ),
  heart: <path d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z" />,
  eye: (
    <>
      <path d="M1.5 12C5 6 19 6 22.5 12 19 18 5 18 1.5 12z" />
      <circle cx="12" cy="12" r="3" className={styles.solid} />
    </>
  ),
  eyeClosed: <path d="M1.5 10C5 16 19 16 22.5 10M5 14l-2 3M12 15v4M19 14l2 3" />,
  undo: <path d="M8 5L3.5 9.5 8 14M4 9.5h10a5.5 5.5 0 0 1 0 11H9" />,
  endTurn: <path d="M5 4l9 8-9 8zM18.5 4v16" />,
  quiet: <path d="M3 9.5h4L12.5 5v14L7 14.5H3zM17 9.5l5 5M22 9.5l-5 5" />,
  arrow: <path d="M3 12h16M13 6l6 6-6 6" />,
  star: (
    <path
      d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z"
      className={styles.solid}
    />
  ),
  starEmpty: <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z" />,
  play: <path d="M7 4l13 8-13 8z" className={styles.solid} />,
  // An open book.
  learn: <path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1zM12 6v14" />,
  skip: <path d="M4 5l7 7-7 7M13 5l7 7-7 7" />,
  cross: <path d="M5 5l14 14M19 5L5 19" />,
  help: <path d="M7.5 8.5a4.5 4.5 0 1 1 6.5 4c-1.4.7-2 1.5-2 3M12 20v.1" />,
  motion: <path d="M2 8c3-4 6-4 10 0s7 4 10 0M2 16c3-4 6-4 10 0s7 4 10 0" />,
  still: <path d="M8 5v14M16 5v14" />,
  again: <path d="M20 12a8 8 0 1 1-2.5-5.8M20 2.5V7h-4.5" />,
  shuffle: <path d="M2 6h4l10 12h5M2 18h4l3-3.6M13 9.6L16 6h5M18 3l3 3-3 3M18 15l3 3-3 3" />,
  sync: (
    <>
      <path d="M5 5h14v14H5zM5 5l14 14M19 5L5 19" />
      <path
        d="M5 2.5A2.5 2.5 0 1 1 5 7.5 2.5 2.5 0 1 1 5 2.5M19 2.5A2.5 2.5 0 1 1 19 7.5 2.5 2.5 0 1 1 19 2.5M5 16.5A2.5 2.5 0 1 1 5 21.5 2.5 2.5 0 1 1 5 16.5M19 16.5A2.5 2.5 0 1 1 19 21.5 2.5 2.5 0 1 1 19 16.5"
        className={styles.solid}
      />
    </>
  ),
};

/** A one-colour sign, in the colour of the text beside it. */
export function Icon({ name }: { name: IconName }): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={styles.icon} data-icon={name}>
      {PATHS[name]}
    </svg>
  );
}
