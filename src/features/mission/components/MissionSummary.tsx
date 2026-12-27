import { useEffect, useId, useRef, type JSX } from 'react';
import { describeEnding, linkPairs } from '../content/copy';
import type { GameState } from '../rules/types';
import styles from './MissionSummary.module.css';

type MissionSummaryProps = {
  game: GameState;
  onRestart: () => void;
};

export function MissionSummary({ game, onRestart }: MissionSummaryProps): JSX.Element | null {
  const headingId = useId();
  const verdictId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ending = describeEnding(game);

  // The board is gone, so the result takes the focus, which also announces it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (ending === null) return null;
  const pairs = linkPairs(game);

  return (
    <section className={styles.summary} aria-labelledby={headingId}>
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        aria-describedby={verdictId}
        className={styles.heading}
      >
        {ending.title}
      </h2>
      <div id={verdictId} className={styles.verdict}>
        {ending.verdict.map((sentence) => (
          <p key={sentence}>{sentence}</p>
        ))}
      </div>
      {ending.advice !== null && <p className={styles.advice}>{ending.advice}</p>}
      <p>{`Turns taken: ${String(game.turn)}`}</p>
      <p>{`Links made: ${String(pairs.length)}`}</p>
      {pairs.length > 0 && (
        <ul aria-label="Links made" className={styles.links}>
          {pairs.map((pair) => (
            <li key={pair}>{pair}</li>
          ))}
        </ul>
      )}
      {ending.healthLeft !== null && <p>{ending.healthLeft}</p>}
      <button type="button" className={styles.again} onClick={onRestart}>
        Play again
      </button>
    </section>
  );
}
