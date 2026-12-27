import { useEffect, useId, useRef, type JSX } from 'react';
import { Person } from '../art/Person';
import { describeEnding, linkPairs } from '../content/copy';
import { randomMission } from '../rules/randomMission';
import { CHARACTER_IDS, type GameState, type MissionDef } from '../rules/types';
import { LinkLines } from './LinkLines';
import styles from './MissionSummary.module.css';

type MissionSummaryProps = {
  game: GameState;
  /** The story sentence of the winning move, if it had one. */
  story?: string | null;
  onStart: (mission: MissionDef) => void;
};

export function MissionSummary(props: MissionSummaryProps): JSX.Element | null {
  const { game, story = null, onStart } = props;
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
      {story !== null && <p className={styles.story}>{story}</p>}
      <div id={verdictId} className={styles.verdict}>
        {ending.verdict.map((sentence) => (
          <p key={sentence}>{sentence}</p>
        ))}
      </div>
      {ending.advice !== null && <p className={styles.advice}>{ending.advice}</p>}
      {/* The same equal two-by-two boxes as the scenes, so the link nodes line up. */}
      <div className={styles.cast}>
        {CHARACTER_IDS.map((id) => {
          const { name, city, skill } = game.mission.characters[id];
          return (
            <p key={id} className={styles.member} data-skill={skill}>
              <span className={styles.who}>
                <Person id={id} skill={skill} crop="face" />
                {`${name}, ${city}`}
              </span>
            </p>
          );
        })}
        <LinkLines game={game} listed={false} />
      </div>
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
      <div className={styles.choices}>
        {/* A lost mission can be put right. A won one is done, so there is only the next. */}
        {game.outcome.status === 'lost' && (
          <button
            type="button"
            className={styles.again}
            onClick={() => {
              onStart(game.mission);
            }}
          >
            Try again
          </button>
        )}
        <button
          type="button"
          className={styles.again}
          onClick={() => {
            onStart(randomMission(game.mission));
          }}
        >
          New mission
        </button>
      </div>
    </section>
  );
}
