import { useId, useRef, type JSX, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../art/Icon';
import { Person } from '../art/Person';
import { SkillSymbol } from '../art/SkillSymbol';
import { EFFECTS, STRIKES } from '../content/copy';
import { CRISES } from '../content/crises';
import { skillName, type PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { strikeOutlook, type StrikeOutlook } from '../rules/forecast';
import { CHARACTER_IDS, type CharacterId, type GameState, type Skill } from '../rules/types';
import { ActionButton, type Guide } from './ActionButton';
import { BorrowPreview } from './BorrowPreview';
import { actionReason } from './actionReason';
import type { Move, SceneEffect } from './effects';
import styles from './SceneCard.module.css';
import { ScenePicture } from './ScenePicture';
import { useReveal } from './useReveal';

type SceneCardProps = {
  game: GameState;
  id: CharacterId;
  /** On a phone, whether this is the scene whose moves are shown, or `null` when all are. */
  selected: boolean | null;
  onSelect: () => void;
  /** Whether this is the scene to look at after a turn, on a phone. */
  spotlight: boolean;
  /** Whether the tutorial is asking for this scene. */
  pointed: boolean;
  /** Whether the tutorial is running. */
  guided: boolean;
  /** What the last move did here, and a count of the moves that did anything here. */
  effect: SceneEffect | undefined;
  move: Move | undefined;
  hunterArrives: boolean;
  shieldRises: boolean;
  moveCount: number;
  /** This scene's place in the replay of a turn, or `undefined` when nothing is replayed. */
  beat: number | undefined;
  /** The move suggested here, if one is, and how many times that has been done. */
  nudge: { type: PlayerAction['type']; count: number } | null;
  /** Whether a borrow being previewed is from this character. */
  aboutToLend: boolean;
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
    selected,
    onSelect,
    spotlight,
    pointed,
    guided,
    effect,
    move,
    hunterArrives,
    shieldRises,
    moveCount,
    beat,
    nudge,
    aboutToLend,
    guideFor,
    onPlay,
    previewLender,
    onPreview,
    onClosePreview,
    onBlocked,
  } = props;
  const borrowRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const caption = useReveal();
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

  const activate = (button: HTMLButtonElement, action: PlayerAction) => {
    if (action.type === 'borrow') {
      onPreview(action.lender);
      return;
    }
    flushSync(() => {
      onPlay(action);
    });
    // A removed button would drop keyboard focus to the page. The tutorial's card takes it instead.
    if (!guided && !button.isConnected) headingRef.current?.focus();
  };
  const compact = selected !== null;
  /** With one person's moves on screen there is room for the verb. */
  const wordFor = (verb: string, each: Skill) =>
    compact ? `${verb} ${skillName(each)}` : skillName(each);
  const shared = {
    game,
    guideFor,
    suggested: nudge?.type,
    onBlocked,
    onActivate: activate,
  };

  return (
    <section
      className={styles.card}
      aria-labelledby={headingId}
      data-skill={skill}
      data-imminent={struckThisTurn}
      data-selected={selected ?? undefined}
      data-pointed={pointed}
      data-beat={beat}
      data-nudge={nudge?.count}
      data-in-borrow={aboutToLend || previewLender !== null}
    >
      {/* Inert under a preview, so keyboard focus cannot go where it cannot be seen. */}
      <div
        className={styles.content}
        inert={previewLender !== null}
        {...(guided ? {} : caption.handlers)}
      >
        <div className={styles.stage}>
          <div key={spotlight ? moveCount : 0} className={styles.frame} data-spotlight={spotlight}>
            <ScenePicture
              game={game}
              id={id}
              effect={effect}
              move={move}
              hunterArrives={hunterArrives}
              shieldRises={shieldRises}
              moveCount={moveCount}
              aboutToLend={aboutToLend}
            />
          </div>
          <div className={styles.words}>
            <h2 id={headingId} ref={headingRef} tabIndex={-1} className={styles.heading}>
              {name}
              <span className={styles.city}>, {city}</span>
            </h2>
            {/* The picture in words: always there to be heard, and shown on asking. */}
            <div className={caption.open && !compact ? styles.caption : 'visually-hidden'}>
              <p>{CRISES[crisis].summary}</p>
              <ul>
                {strikes.map(({ text }) => (
                  <li key={text}>{text}</li>
                ))}
                {statuses.map((status) => (
                  <li key={status}>{status}</li>
                ))}
              </ul>
            </div>
            <div className="visually-hidden">
              <p>{`Skill: ${skillName(skill)}`}</p>
              <p>{`Health ${String(health)} of ${String(maxHealth)}`}</p>
              <p>{step === null ? 'Clear' : `Now: ${skillName(step)}`}</p>
              {nextSteps.length > 0 && <p>{`Next: ${nextSteps.map(skillName).join(', ')}`}</p>}
            </div>
          </div>
          {compact && (
            <button
              type="button"
              className={styles.select}
              aria-label={`Show ${name}'s moves`}
              aria-pressed={selected}
              aria-disabled={guided && !pointed}
              tabIndex={guided && !pointed ? -1 : undefined}
              onClick={() => {
                if (!guided || pointed) onSelect();
              }}
            />
          )}
        </div>
        {selected !== false && (
          <div className={styles.actions}>
            {compact && (
              // Said in full above, for a screen reader.
              <p aria-hidden="true" className={styles.situation}>
                <b>{name}:</b>{' '}
                {[CRISES[crisis].summary, ...strikes.map(({ text }) => text), ...statuses].join(
                  '. ',
                )}
                .{nextSteps.length > 0 && ` Next: ${nextSteps.map(skillName).join(', ')}.`}
              </p>
            )}
            {/* A different action is a different button, so focus is never silently relabelled. */}
            {step === skill && (
              <SceneAction
                key={step}
                {...shared}
                label={`Use ${skillName(step)}`}
                word={wordFor('Use', step)}
                visual={<SkillOf id={id} skill={skill} />}
                action={{ type: 'use', actor: id }}
              />
            )}
            {step !== null && step !== skill && lender !== undefined && (
              <SceneAction
                key={step}
                {...shared}
                ref={borrowRef}
                label={`Borrow ${skillName(step)} from ${characters[lender].name}`}
                word={wordFor('Borrow', step)}
                visual={<SkillOf id={lender} skill={step} />}
                action={{ type: 'borrow', actor: id, lender }}
              />
            )}
            <SceneAction
              key="cover"
              {...shared}
              label="Take cover"
              word="Cover"
              visual={<Icon name="shield" />}
              action={{ type: 'cover', target: id }}
              effect={EFFECTS.cover}
            />
          </div>
        )}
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
            // The tutorial's card has taken the focus.
            if (guided) return;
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

/** Whose skill a button uses. */
function SkillOf({ id, skill }: { id: CharacterId; skill: Skill }): JSX.Element {
  return (
    <>
      <Person id={id} skill={skill} crop="face" />
      <SkillSymbol skill={skill} size="small" />
    </>
  );
}

type SceneActionProps = {
  game: GameState;
  label: string;
  word: string;
  visual: ReactNode;
  action: PlayerAction;
  effect?: string;
  guideFor: (action: PlayerAction) => Guide | undefined;
  suggested: PlayerAction['type'] | undefined;
  onBlocked: (reason: string) => void;
  onActivate: (button: HTMLButtonElement, action: PlayerAction) => void;
  ref?: Ref<HTMLButtonElement>;
};

function SceneAction(props: SceneActionProps): JSX.Element {
  const { game, label, word, visual, action, effect, ref } = props;
  const { guideFor, suggested, onBlocked, onActivate } = props;

  return (
    <ActionButton
      ref={ref}
      label={label}
      word={word}
      visual={visual}
      reason={actionReason(game, action)}
      effect={effect}
      guide={guideFor(action)}
      mark={suggested === action.type ? 'suggested' : undefined}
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
