import { useId, useRef, type JSX } from 'react';
import { flushSync } from 'react-dom';
import { skillName, type PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { turnsUntilStrike } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import { ActionButton } from './ActionButton';
import { BorrowPreview } from './BorrowPreview';
import { actionReason } from './actionReason';
import styles from './SceneCard.module.css';

type SceneCardProps = {
  game: GameState;
  id: CharacterId;
  onPlay: (action: PlayerAction) => void;
  /** The lender whose borrow is being previewed over this scene, or `null`. */
  previewLender: CharacterId | null;
  onPreview: (lender: CharacterId) => void;
  onClosePreview: () => void;
  onBlocked: (reason: string) => void;
};

export function SceneCard(props: SceneCardProps): JSX.Element {
  const { game, id, onPlay, previewLender, onPreview, onClosePreview, onBlocked } = props;
  const borrowRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { characters, maxHealth } = game.mission;
  const { name, city, skill, crisis, steps } = characters[id];
  const { health, stepsCleared, activity, covered } = game.characters[id];
  const step = currentStep(game, id);
  const nextSteps = steps.slice(stepsCleared + 1);
  const strikeIn = turnsUntilStrike(game, id);
  const lender = CHARACTER_IDS.find((other) => characters[other].skill === step);
  const statuses = [
    activity === 'lent' && 'Exposed',
    covered && 'In cover',
    game.hunterCity === id && 'Hunter here',
    step === null && 'Clear',
  ].filter((status) => status !== false);

  const actionButton = (label: string, action: PlayerAction): JSX.Element => (
    <ActionButton
      // A different action is a different button, so focus is never silently relabelled.
      key={label}
      ref={action.type === 'borrow' ? borrowRef : undefined}
      label={label}
      reason={actionReason(game, action)}
      onBlocked={onBlocked}
      onActivate={(button) => {
        if (action.type === 'borrow') {
          onPreview(action.lender);
          return;
        }
        flushSync(() => {
          onPlay(action);
        });
        // A removed button would drop keyboard focus to the page.
        if (!button.isConnected) headingRef.current?.focus();
      }}
    />
  );

  return (
    <section
      className={styles.card}
      aria-labelledby={headingId}
      data-city={id}
      data-imminent={strikeIn === 0}
    >
      {/* Inert under a preview, so keyboard focus cannot go where it cannot be seen. */}
      <div className={styles.content} inert={previewLender !== null}>
        <header className={styles.header}>
          <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>
            {name}, {city}
          </h2>
          <p className={styles.skill}>{`Skill: ${skillName(skill)}`}</p>
          <p className={styles.health}>
            <span>
              Health {health} of {maxHealth}
            </span>
            <span aria-hidden="true" className={styles.pips}>
              {Array.from({ length: maxHealth }, (_, point) => (
                <span key={point} className={styles.pip} data-full={point < health} />
              ))}
            </span>
          </p>
        </header>
        <p className={styles.detail}>{crisis}</p>
        <div className={styles.stepRow}>
          {step !== null && <p className={styles.step}>{`Now: ${skillName(step)}`}</p>}
          <p className={styles.strike} data-imminent={strikeIn === 0}>
            {strikeText(strikeIn)}
          </p>
        </div>
        {/* Empty rows stay, so a move never changes the height of a scene. */}
        <div className={styles.next}>
          {nextSteps.length > 0 && (
            <p className={styles.detail}>{`Next: ${nextSteps.map(skillName).join(', ')}`}</p>
          )}
        </div>
        <ul className={styles.badges}>
          {statuses.map((status) => (
            <li key={status} className={styles.status}>
              {status}
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          {step === skill && actionButton(`Use ${skillName(step)}`, { type: 'use', actor: id })}
          {step !== null &&
            step !== skill &&
            lender !== undefined &&
            actionButton(`Borrow ${skillName(step)} from ${characters[lender].name}`, {
              type: 'borrow',
              actor: id,
              lender,
            })}
          {actionButton('Take cover', { type: 'cover', target: id })}
        </div>
      </div>
      {previewLender !== null && (
        <BorrowPreview
          game={game}
          actor={id}
          lender={previewLender}
          onConfirm={() => {
            const button = borrowRef.current;
            flushSync(() => {
              onPlay({ type: 'borrow', actor: id, lender: previewLender });
            });
            // Borrowing usually removes the button, and another may have taken its place.
            if (button?.isConnected) button.focus();
            else headingRef.current?.focus();
          }}
          onCancel={() => {
            flushSync(onClosePreview);
            borrowRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}

function strikeText(turns: number | null): string {
  if (turns === null) return 'No more strikes';
  if (turns === 0) return 'Strike this turn';
  return `Strike in ${String(turns)} ${turns === 1 ? 'turn' : 'turns'}`;
}
