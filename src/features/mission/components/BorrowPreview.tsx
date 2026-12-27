import { useEffect, useId, useRef, type JSX } from 'react';
import { damageClauses, PREVIEW, previewTitle } from '../content/copy';
import { applyAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { forecast } from '../rules/forecast';
import { resolveStrikes } from '../rules/resolveStrikes';
import type { CharacterId, GameState } from '../rules/types';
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
        {previewTitle(
          game.mission.characters[actor].name,
          step,
          game.mission.characters[lender].name,
        )}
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
  if (after.outcome.status === 'won') return [PREVIEW.win];

  const { characters, lossAt } = after.mission;
  const cost = [PREVIEW.trace(before.trace, after.trace), PREVIEW.exposed(characters[lender].name)];
  const { traceLoss, hunterCity, damage } = forecast(after);
  if (traceLoss) return [...cost, PREVIEW.traceLimit(lossAt)];

  if (hunterCity !== null) {
    const move = before.hunterCity === hunterCity ? PREVIEW.hunterStays : PREVIEW.hunterGoes;
    cost.push(move(characters[hunterCity].city));
  } else if (before.hunterCity !== null) {
    cost.push(PREVIEW.hunterLeaves(characters[before.hunterCity].city));
  }
  const { taken, captured } = resolveStrikes(after, damage);
  return [...cost, PREVIEW.endingNow(damageClauses(after, taken, 'takes', captured))];
}
