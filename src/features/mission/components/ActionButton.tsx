import { useId, type JSX, type Ref } from 'react';
import styles from './ActionButton.module.css';

type ActionButtonProps = {
  label: string;
  /** Why the action is unavailable, or `null` if it can be taken. */
  reason: string | null;
  /** What the action does, always shown under the button. */
  effect?: string;
  /** The ID of text elsewhere that describes the action. */
  describedBy?: string;
  onActivate: (button: HTMLButtonElement) => void;
  /** Called instead of `onActivate` when the action is unavailable. */
  onBlocked?: (reason: string) => void;
  ref?: Ref<HTMLButtonElement>;
};

/** An unavailable button stays focusable, shows its reason and does nothing when activated. */
export function ActionButton(props: ActionButtonProps): JSX.Element {
  const { label, reason, effect, describedBy, onActivate, onBlocked, ref } = props;
  const effectId = useId();
  const reasonId = useId();
  const unavailable = reason !== null;
  const descriptions = [
    effect !== undefined && effectId,
    describedBy,
    unavailable && reasonId,
  ].filter((id) => typeof id === 'string');

  return (
    <div className={styles.action}>
      <button
        ref={ref}
        type="button"
        className={styles.button}
        aria-disabled={unavailable}
        aria-describedby={descriptions.length > 0 ? descriptions.join(' ') : undefined}
        onClick={(event) => {
          if (unavailable) onBlocked?.(reason);
          else onActivate(event.currentTarget);
        }}
      >
        {label}
      </button>
      {effect !== undefined && (
        <p id={effectId} className={styles.effect}>
          {effect}
        </p>
      )}
      {unavailable && (
        <p id={reasonId} className={styles.reason}>
          {reason}
        </p>
      )}
    </div>
  );
}
