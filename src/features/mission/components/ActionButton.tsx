import { useId, type JSX, type ReactNode, type Ref } from 'react';
import { LOCKED } from '../content/tutorial';
import styles from './ActionButton.module.css';
import { useReveal } from './useReveal';

/** During the tutorial, whether this is the button to press or one that must wait. */
export type Guide = 'target' | 'locked';

type ActionButtonProps = {
  /** The full name of the action. */
  label: string;
  /** One word of the label to show on the button instead of all of it. */
  word?: string;
  /** Pictures before the word. */
  visual?: ReactNode;
  /** A short figure after the word, already covered by the effect. */
  figure?: string;
  /** Why the action is unavailable, or `null` if it can be taken. */
  reason: string | null;
  /** What the action does. */
  effect?: string | undefined;
  /** The ID of text elsewhere that describes the action. */
  describedBy?: string;
  guide?: Guide | undefined;
  /** Draws the eye: `ready` when it is the only thing left to do, `suggested` as advice. */
  mark?: 'ready' | 'suggested' | undefined;
  onActivate: (button: HTMLButtonElement) => void;
  /** Called instead of `onActivate` when the action is unavailable. */
  onBlocked?: (reason: string) => void;
  ref?: Ref<HTMLButtonElement> | undefined;
};

/** An unavailable button stays focusable, shows its reason and does nothing when activated. */
export function ActionButton(props: ActionButtonProps): JSX.Element {
  const {
    label,
    word,
    visual,
    figure,
    effect,
    describedBy,
    guide,
    mark,
    onActivate,
    onBlocked,
    ref,
  } = props;
  const locked = guide === 'locked';
  const reason = locked ? LOCKED : props.reason;
  const effectId = useId();
  const reasonId = useId();
  const unavailable = reason !== null;
  const tip = useReveal(word !== undefined || effect !== undefined || unavailable);
  const descriptions = [
    effect !== undefined && effectId,
    describedBy,
    unavailable && reasonId,
  ].filter((id) => typeof id === 'string');

  return (
    <div className={styles.action} data-guide={guide} data-mark={mark} {...tip.handlers}>
      <button
        ref={ref}
        type="button"
        className={styles.button}
        aria-label={word === undefined ? undefined : label}
        aria-disabled={unavailable}
        // In the dark, where the keyboard should not stop either.
        tabIndex={locked ? -1 : undefined}
        aria-describedby={descriptions.length > 0 ? descriptions.join(' ') : undefined}
        onClick={(event) => {
          if (unavailable) {
            tip.show();
            onBlocked?.(reason);
          } else onActivate(event.currentTarget);
        }}
      >
        {visual}
        {word ?? label}
        {figure !== undefined && (
          <span aria-hidden="true" className={styles.figure}>
            {figure}
          </span>
        )}
      </button>
      {/* Always there to be heard. It is shown on pointing at the button or reaching it by keyboard. */}
      <div className={tip.open ? styles.tip : 'visually-hidden'}>
        {word !== undefined && <p aria-hidden="true">{label}</p>}
        {effect !== undefined && <p id={effectId}>{effect}</p>}
        {unavailable && <p id={reasonId}>{reason}</p>}
      </div>
    </div>
  );
}
