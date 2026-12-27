import { useEffect, useId, useRef, type JSX } from 'react';
import { damageClauses } from '../content/copy';
import { applyAction, skillName } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { forecast } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import { ActionButton } from './ActionButton';
import styles from './BorrowPreview.module.css';

type BorrowPreviewProps = {
  game: GameState;
  actor: CharacterId;
  lender: CharacterId;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * What a borrow would cost, laid over the borrower's scene. Focus goes to the panel, not to
 * Confirm, so a repeated Enter cannot borrow by accident.
 */
export function BorrowPreview(props: BorrowPreviewProps): JSX.Element | null {
  const { game, actor, lender, onConfirm, onCancel } = props;
  const titleId = useId();
  const factsId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', cancelOnEscape);
    return () => {
      document.removeEventListener('keydown', cancelOnEscape);
    };
  }, [onCancel]);

  const step = currentStep(game, actor);
  const result = applyAction(game, { type: 'borrow', actor, lender });
  if (step === null || !result.ok) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-labelledby={titleId}
      aria-describedby={factsId}
      tabIndex={-1}
      className={styles.preview}
    >
      <h3 id={titleId} className={styles.title}>
        {`Borrow ${skillName(step)} from ${game.mission.characters[lender].name}`}
      </h3>
      {/* Above the facts, so neither button lands where Borrow was. */}
      <div className={styles.buttons}>
        <ActionButton label="Confirm" reason={null} onActivate={onConfirm} />
        <ActionButton label="Cancel" reason={null} onActivate={onCancel} />
      </div>
      <div id={factsId} className={styles.facts}>
        {consequences(game, result.state, lender).map((fact) => (
          <p key={fact}>{fact}</p>
        ))}
      </div>
    </div>
  );
}

function consequences(before: GameState, after: GameState, lender: CharacterId): string[] {
  // Winning happens before any strike, so no cost matters any more.
  if (after.outcome.status === 'won') return ['This gets everyone out.'];

  const { name, city } = after.mission.characters[lender];
  const cost = [
    `Trace ${String(before.trace)}% to ${String(after.trace)}%`,
    `${name} will be exposed: damage doubles this turn.`,
  ];
  const { traceLoss, hunterCity, damage } = forecast(after);
  if (traceLoss) {
    const limit = String(after.mission.lossAt);
    return [...cost, `Trace will reach ${limit}%. Go quiet or win before ending the turn.`];
  }
  if (hunterCity === lender) {
    const verb = before.hunterCity === lender ? 'stay in' : 'go to';
    cost.push(`The hunter will ${verb} ${city}.`);
  }
  const hurt = damageClauses(after, limitToHealth(after, damage), 'takes');
  return [...cost, `If you end the turn now: ${hurt ?? 'nobody is hurt'}.`];
}

/** A strike cannot take more health than a character has. */
function limitToHealth(
  state: GameState,
  damage: Record<CharacterId, number>,
): Record<CharacterId, number> {
  const limited = { ...damage };
  for (const id of CHARACTER_IDS) limited[id] = Math.min(damage[id], state.characters[id].health);
  return limited;
}
