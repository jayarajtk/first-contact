import { useId, useRef, type JSX, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { EFFECTS, STRIKES } from '../content/copy';
import { skillName, type PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { strikeOutlook, type StrikeOutlook } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import { ActionButton, type Guide } from './ActionButton';
import { BorrowPreview } from './BorrowPreview';
import { actionReason } from './actionReason';
import styles from './SceneCard.module.css';

type SceneCardProps = {
  game: GameState;
  id: CharacterId;
  /** Whether the tutorial is running. */
  guided: boolean;
  /** What the tutorial makes of an action, or `undefined` when it is not running. */
  guideFor: (action: PlayerAction) => Guide | undefined;
  onPlay: (action: PlayerAction) => void;
  /** The lender whose borrow is being previewed over this scene, or `null`. */
  previewLender: CharacterId | null;
  onPreview: (lender: CharacterId) => void;
  onClosePreview: () => void;
  onBlocked: (reason: string) => void;
};

export function SceneCard(props: SceneCardProps): JSX.Element {
  const {
    game,
    id,
    guided,
    guideFor,
    onPlay,
    previewLender,
    onPreview,
    onClosePreview,
    onBlocked,
  } = props;
  const borrowRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { characters, maxHealth } = game.mission;
  const { name, city, skill, crisis, steps } = characters[id];
  const { health, stepsCleared, activity, covered } = game.characters[id];
  const step = currentStep(game, id);
  const nextSteps = steps.slice(stepsCleared + 1);
  const strikes = strikeLabels(strikeOutlook(game, id));
  const struckThisTurn = strikes.some(({ imminent }) => imminent);
  const lender = CHARACTER_IDS.find((other) => characters[other].skill === step);
  const statuses = [
    // Cover blocks all damage, so there is nothing left for exposure to double.
    activity === 'lent' && !covered && 'Exposed',
    covered && 'In cover',
  ].filter((status) => status !== false);

  // The tutorial scrolls to its next button, which moving the focus must not undo.
  const focusOptions = { preventScroll: guided };

  const activate = (button: HTMLButtonElement, action: PlayerAction) => {
    if (action.type === 'borrow') {
      onPreview(action.lender);
      return;
    }
    flushSync(() => {
      onPlay(action);
    });
    // A removed button would drop keyboard focus to the page.
    if (!button.isConnected) headingRef.current?.focus(focusOptions);
  };
  const shared = { game, guideFor, onBlocked, onActivate: activate };

  return (
    <section
      className={styles.card}
      aria-labelledby={headingId}
      data-skill={skill}
      data-imminent={struckThisTurn}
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
          <p className={styles.step}>{step === null ? 'Clear' : `Now: ${skillName(step)}`}</p>
          {nextSteps.length > 0 && (
            <p className={styles.detail}>{`Next: ${nextSteps.map(skillName).join(', ')}`}</p>
          )}
        </div>
        <ul className={styles.badges}>
          {strikes.map(({ text, imminent }) => (
            <li key={text} className={styles.strike} data-imminent={imminent}>
              {text}
            </li>
          ))}
          {statuses.map((status) => (
            <li key={status} className={styles.status}>
              {status}
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          {/* A different action is a different button, so focus is never silently relabelled. */}
          {step === skill && (
            <SceneAction
              key={step}
              {...shared}
              label={`Use ${skillName(step)}`}
              action={{ type: 'use', actor: id }}
            />
          )}
          {step !== null && step !== skill && lender !== undefined && (
            <SceneAction
              key={step}
              {...shared}
              ref={borrowRef}
              label={`Borrow ${skillName(step)} from ${characters[lender].name}`}
              action={{ type: 'borrow', actor: id, lender }}
            />
          )}
          <SceneAction
            key="cover"
            {...shared}
            label="Take cover"
            action={{ type: 'cover', target: id }}
            effect={EFFECTS.cover}
          />
        </div>
      </div>
      {previewLender !== null && (
        <BorrowPreview
          game={game}
          actor={id}
          lender={previewLender}
          guided={guideFor({ type: 'borrow', actor: id, lender: previewLender }) === 'target'}
          onConfirm={() => {
            const button = borrowRef.current;
            flushSync(() => {
              onPlay({ type: 'borrow', actor: id, lender: previewLender });
            });
            // Borrowing usually removes the button, and another may have taken its place.
            if (button?.isConnected) button.focus(focusOptions);
            else headingRef.current?.focus(focusOptions);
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

type SceneActionProps = {
  game: GameState;
  label: string;
  action: PlayerAction;
  effect?: string;
  guideFor: (action: PlayerAction) => Guide | undefined;
  onBlocked: (reason: string) => void;
  onActivate: (button: HTMLButtonElement, action: PlayerAction) => void;
  ref?: Ref<HTMLButtonElement>;
};

function SceneAction(props: SceneActionProps): JSX.Element {
  const { game, label, action, effect, guideFor, onBlocked, onActivate, ref } = props;

  return (
    <ActionButton
      ref={ref}
      label={label}
      reason={actionReason(game, action)}
      effect={effect}
      guide={guideFor(action)}
      onBlocked={onBlocked}
      onActivate={(button) => {
        onActivate(button, action);
      }}
    />
  );
}

type StrikeLabel = { text: string; imminent: boolean };

function strikeLabels({ localIn, hunter, blocked }: StrikeOutlook): StrikeLabel[] {
  const labels: StrikeLabel[] = [];
  if (localIn === null) labels.push({ text: STRIKES.over, imminent: false });
  else if (localIn > 0) labels.push({ text: STRIKES.later(localIn), imminent: false });
  else labels.push({ text: blocked ? STRIKES.blocked : STRIKES.now, imminent: !blocked });

  if (hunter) {
    labels.push({ text: blocked ? STRIKES.hunterBlocked : STRIKES.hunter, imminent: !blocked });
  }
  return labels;
}
