import { useEffect, useId, useRef, type JSX, type Ref } from 'react';
import { LOCKED } from '../content/tutorial';
import styles from './ActionButton.module.css';

/** During the tutorial, whether this is the button to press or one that must wait. */
export type Guide = 'target' | 'locked';

type ActionButtonProps = {
  label: string;
  /** Why the action is unavailable, or `null` if it can be taken. */
  reason: string | null;
  /** What the action does, always shown under the button. */
  effect?: string | undefined;
  /** The ID of text elsewhere that describes the action. */
  describedBy?: string;
  guide?: Guide | undefined;
  onActivate: (button: HTMLButtonElement) => void;
  /** Called instead of `onActivate` when the action is unavailable. */
  onBlocked?: (reason: string) => void;
  ref?: Ref<HTMLButtonElement> | undefined;
};

/** An unavailable button stays focusable, shows its reason and does nothing when activated. */
export function ActionButton(props: ActionButtonProps): JSX.Element {
  const { label, effect, describedBy, guide, onActivate, onBlocked, ref } = props;
  const locked = guide === 'locked';
  const reason = locked ? LOCKED : props.reason;
  const slotRef = useRef<HTMLDivElement>(null);
  const effectId = useId();
  const reasonId = useId();
  const unavailable = reason !== null;
  const descriptions = [
    effect !== undefined && effectId,
    describedBy,
    unavailable && reasonId,
  ].filter((id) => typeof id === 'string');

  useEffect(() => {
    if (guide === 'target') slotRef.current?.scrollIntoView({ block: 'nearest' });
  }, [guide]);

  return (
    <div ref={slotRef} className={styles.action} data-guide={guide}>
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
        <p id={reasonId} className={locked ? 'visually-hidden' : styles.reason}>
          {reason}
        </p>
      )}
    </div>
  );
}
