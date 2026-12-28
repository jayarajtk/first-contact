import { useEffect, useId, useRef, type JSX } from 'react';
import { Icon } from '../art/Icon';
import { Person } from '../art/Person';
import { SkillSymbol } from '../art/SkillSymbol';
import { damageClauses, hunterForecast, PREVIEW, previewTitle } from '../content/copy';
import { applyAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { canQuietBelowLimit, forecast } from '../rules/forecast';
import { resolveStrikes } from '../rules/resolveStrikes';
import type { CharacterId, GameState } from '../rules/types';
import { ActionButton } from './ActionButton';
import styles from './BorrowPreview.module.css';

type BorrowPreviewProps = {
  game: GameState;
  actor: CharacterId;
  lender: CharacterId;
  /** Marks Confirm as the button the tutorial asks for. */
  guided: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * What a borrow would cost, laid over the borrower's scene. Focus goes to the panel, not to
 * Confirm, so a repeated Enter cannot borrow by accident.
 */
export function BorrowPreview(props: BorrowPreviewProps): JSX.Element | null {
  const { game, actor, lender, guided, onConfirm, onCancel } = props;
  const titleId = useId();
  const factsId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The tutorial scrolls to Confirm itself.
    panelRef.current?.focus({ preventScroll: guided });
  }, [guided]);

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
      data-light="preview"
      className={styles.preview}
    >
      <div className={styles.people}>
        <Person id={lender} skill={step} crop="face" />
        <Icon name="arrow" />
        <SkillSymbol skill={step} size="small" />
        <Icon name="arrow" />
        <Person id={actor} skill={game.mission.characters[actor].skill} crop="face" />
      </div>
      <h3 id={titleId} className={styles.title}>
        {previewTitle(
          game.mission.characters[actor].name,
          step,
          game.mission.characters[lender].name,
        )}
      </h3>
      {/* Beside the borrower rather than over them, and above the facts, so neither button lands where Borrow was. */}
      <div className={styles.buttons}>
        <ActionButton
          label="Confirm"
          visual={<Icon name="tick" />}
          reason={null}
          guide={guided ? 'target' : undefined}
          onActivate={onConfirm}
        />
        <ActionButton
          label="Cancel"
          visual={<Icon name="cross" />}
          reason={null}
          onActivate={onCancel}
        />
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
  const { traceLoss, damage } = forecast(after);
  if (traceLoss) return [...cost, PREVIEW.traceLimit(lossAt, canQuietBelowLimit(after))];

  const hunter = hunterForecast(before.hunterCity, after);
  if (hunter !== null) cost.push(hunter);
  const { taken, captured } = resolveStrikes(after, damage);
  return [...cost, PREVIEW.endingAfter(damageClauses(after, taken, 'takes', captured))];
}
