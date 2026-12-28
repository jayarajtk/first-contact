import { useEffect, useId, useRef, type JSX } from 'react';
import { Icon } from '../art/Icon';
import { describeEnding, describeRating, describeTotal, linkPairs, retell } from '../content/copy';
import { randomMission } from '../rules/randomMission';
import type { GameState, MissionDef } from '../rules/types';
import { EndingPicture } from './EndingPicture';
import styles from './MissionSummary.module.css';

type MissionSummaryProps = {
  game: GameState;
  /** The stars won in this browser, and how many of them are new. */
  stars?: { total: number; gained: number };
  onStart: (mission: MissionDef) => void;
};

export function MissionSummary(props: MissionSummaryProps): JSX.Element | null {
  const { game, stars = { total: 0, gained: 0 }, onStart } = props;
  const headingId = useId();
  const ratingId = useId();
  const verdictId = useId();
  const storyId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ending = describeEnding(game);
  const rating = describeRating(game);

  // The board is gone, so the result takes the focus, which also announces it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (ending === null) return null;
  const won = game.outcome.status === 'won';
  const pairs = won ? linkPairs(game) : [];
  const story = won ? retell(game) : [];
  // Read with the heading when it takes the focus. Either can be missing.
  const about = [rating !== null && ratingId, ending.verdict.length > 0 && verdictId];

  return (
    <section className={styles.summary} aria-labelledby={headingId}>
      <h2
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        aria-describedby={about.filter((id) => id !== false).join(' ') || undefined}
        className={styles.heading}
      >
        {ending.title}
      </h2>
      {rating !== null && (
        <div id={ratingId} className={styles.rating}>
          <p className="visually-hidden">{`${String(rating.stars)} of 3 stars`}</p>
          <span aria-hidden="true" className={styles.stars}>
            {[1, 2, 3].map((star) => (
              <Icon key={star} name={star <= rating.stars ? 'star' : 'starEmpty'} />
            ))}
          </span>
          <p className={styles.result}>{rating.result}</p>
          <p>{rating.next}</p>
        </div>
      )}
      {ending.verdict.length > 0 && (
        <div id={verdictId} className={styles.verdict}>
          {ending.verdict.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
        </div>
      )}
      <EndingPicture game={game} />
      {story.length > 0 && (
        <section aria-labelledby={storyId} className={styles.story}>
          <h3 id={storyId}>How they did it</h3>
          {story.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </section>
      )}
      {ending.advice !== null && <p className={styles.advice}>{ending.advice}</p>}
      {rating === null && <p>{`Turns taken: ${String(game.turn)}`}</p>}
      {pairs.length > 0 && (
        // The lines in the picture say it to the eye.
        <ul aria-label="Links made" className="visually-hidden">
          {pairs.map((pair) => (
            <li key={pair}>{pair}</li>
          ))}
        </ul>
      )}
      {ending.healthLeft !== null && (
        <div className={styles.tally}>
          <p>{ending.healthLeft}</p>
          {rating !== null && <p>{describeTotal(stars.total, stars.gained)}</p>}
        </div>
      )}
      <div className={styles.choices}>
        {/* A lost mission can be put right and a rated one done faster. Any other is finished. */}
        {(game.outcome.status === 'lost' || rating !== null) && (
          <button
            type="button"
            className={`with-icon ${styles.again ?? ''}`}
            onClick={() => {
              onStart(game.mission);
            }}
          >
            <Icon name="again" />
            {rating === null ? 'Try again' : 'Play it again'}
          </button>
        )}
        <button
          type="button"
          className={`with-icon ${styles.again ?? ''}`}
          onClick={() => {
            onStart(randomMission(game.mission));
          }}
        >
          <Icon name="shuffle" />
          New mission
        </button>
      </div>
    </section>
  );
}
