import { useEffect, useId, useRef, type JSX } from 'react';
import { Icon } from '../art/Icon';
import { ActionButton } from './ActionButton';
import styles from './EndTurnConfirm.module.css';

type EndTurnConfirmProps = {
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * An inline question. Focus goes to the panel, not to a button, so a repeated Enter or a
 * held key cannot confirm by accident.
 */
export function EndTurnConfirm({ onConfirm, onCancel }: EndTurnConfirmProps): JSX.Element {
  const questionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    const cancelOnEscape = (event: KeyboardEvent) => {
      // An open label takes the first Escape for itself.
      if (event.key === 'Escape' && !event.defaultPrevented) onCancel();
    };
    document.addEventListener('keydown', cancelOnEscape);
    return () => {
      document.removeEventListener('keydown', cancelOnEscape);
    };
  }, [onCancel]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-labelledby={questionId}
      tabIndex={-1}
      className={styles.confirm}
    >
      <p id={questionId} className={styles.question}>
        End turn without acting?
      </p>
      <ActionButton
        label="End turn anyway"
        visual={<Icon name="endTurn" />}
        reason={null}
        onActivate={onConfirm}
      />
      <ActionButton
        label="Keep playing"
        visual={<Icon name="play" />}
        reason={null}
        onActivate={onCancel}
      />
    </div>
  );
}
