import type { JSX } from 'react';
import styles from './Hint.module.css';

type HintProps = {
  text: string;
  onDismiss: () => void;
};

export function Hint({ text, onDismiss }: HintProps): JSX.Element {
  return (
    <div className={styles.hint}>
      <p className={styles.text}>{text}</p>
      <button
        type="button"
        className={styles.dismiss}
        aria-label="Dismiss hint"
        onClick={onDismiss}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}
