import { useId, type JSX, type Ref } from 'react';
import styles from './ActionButton.module.css';

type ActionButtonProps = {
  label: string;
  /** Why the action is unavailable, or `null` if it can be taken. */
  reason: string | null;
  onActivate: (button: HTMLButtonElement) => void;
  ref?: Ref<HTMLButtonElement>;
};

/** An unavailable button stays focusable, shows its reason and does nothing when activated. */
export function ActionButton({ label, reason, onActivate, ref }: ActionButtonProps): JSX.Element {
  const reasonId = useId();
  const unavailable = reason !== null;

  return (
    <div className={styles.action}>
      <button
        ref={ref}
        type="button"
        className={styles.button}
        aria-disabled={unavailable}
        aria-describedby={unavailable ? reasonId : undefined}
        onClick={(event) => {
          if (!unavailable) onActivate(event.currentTarget);
        }}
      >
        {label}
      </button>
      {unavailable && (
        <p id={reasonId} className={styles.reason}>
          {reason}
        </p>
      )}
    </div>
  );
}
