import { useId, type CSSProperties, type JSX, type Ref } from 'react';
import { Icon } from '../art/Icon';
import type { Card } from '../content/tutorial';
import styles from './Coach.module.css';

type CoachProps = {
  /** How far along the tutorial is. */
  label: string;
  card: Card;
  /** Whether it asks for a move. If not, it has its own button to go on. */
  asks: boolean;
  last: boolean;
  style: CSSProperties;
  onNext: () => void;
  onSkip: () => void;
  ref: Ref<HTMLDivElement>;
};

/** The tutorial's card: what to do, why, and what the numbers on the screen point at. */
export function Coach(props: CoachProps): JSX.Element {
  const { label, card, asks, last, style, onNext, onSkip, ref } = props;
  const textId = useId();

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Tutorial"
      aria-describedby={textId}
      tabIndex={-1}
      className={styles.coach}
      style={style}
    >
      <div className={styles.top}>
        <p className={styles.count}>{label}</p>
        {!last && (
          <button type="button" className={`with-icon ${styles.skip ?? ''}`} onClick={onSkip}>
            <Icon name="skip" />
            Skip tutorial
          </button>
        )}
        {!asks && (
          <button type="button" className={`with-icon ${styles.next ?? ''}`} onClick={onNext}>
            <Icon name={last ? 'tick' : 'arrow'} />
            {last ? 'Finish tutorial' : 'Next'}
          </button>
        )}
      </div>
      <div id={textId}>
        <p className={styles.title}>{`${card.title}.`}</p>
        <p className={styles.why}>
          {asks && <b>Why: </b>}
          {card.why}
        </p>
        <ol className={styles.notices}>
          {card.notices.map(({ light, text }, order) => (
            <li key={light}>
              <span className={styles.number}>{order + 1}</span>
              {text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
