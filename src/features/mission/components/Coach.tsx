import { useId, type JSX, type Ref } from 'react';
import { TUTORIAL } from '../content/tutorial';
import styles from './Coach.module.css';

type CoachProps = {
  /** Which step this is, from 0. */
  index: number;
  text: string;
  /** What the last move or turn did, or `null`. */
  news: string | null;
  /** Whether the step is only read, so it has its own button to go on. */
  readOnly: boolean;
  onNext: () => void;
  onSkip: () => void;
  ref: Ref<HTMLDivElement>;
};

/** The tutorial's instruction. It takes the focus when a step has no button on the board. */
export function Coach(props: CoachProps): JSX.Element {
  const { index, text, news, readOnly, onNext, onSkip, ref } = props;
  const textId = useId();
  const last = index === TUTORIAL.length - 1;

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Tutorial"
      aria-describedby={textId}
      tabIndex={-1}
      className={styles.coach}
    >
      <div className={styles.body}>
        <p className={styles.news}>
          <span className={styles.count}>
            {`Tutorial ${String(index + 1)} of ${String(TUTORIAL.length)}`}
          </span>
          {news !== null && <span>{news}</span>}
        </p>
        <p id={textId} className={styles.text}>
          {text}
        </p>
      </div>
      <div className={styles.buttons}>
        {readOnly && (
          <button type="button" className={styles.next} onClick={onNext}>
            {last ? 'Finish tutorial' : 'Next'}
          </button>
        )}
        {!last && (
          <button type="button" className={styles.skip} onClick={onSkip}>
            Skip tutorial
          </button>
        )}
      </div>
    </div>
  );
}
