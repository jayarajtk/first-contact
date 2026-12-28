import { useEffect, useId, useReducer, useRef, useState, type JSX } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../art/Icon';
import { Logo } from '../art/Logo';
import { Person } from '../art/Person';
import {
  ALL_SAFE,
  describeForecast,
  describeRating,
  describeMove,
  describeSuggestion,
  describeTurn,
  describeUndo,
  EFFECTS,
  HINTS,
  storyFor,
} from '../content/copy';
import { cardFor, isExpected, TUTORIAL, type Card, type Stage } from '../content/tutorial';
import { applyAction, type PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
import { mostInDanger } from '../rules/forecast';
import { FIRST_CONTACT } from '../rules/firstContact';
import { CHARACTER_IDS, type CharacterId, type GameState, type MissionDef } from '../rules/types';
import {
  createSession,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from '../session/sessionReducer';
import type { Move, Progress } from '../session/savedMission';
import { addStars } from '../session/totalStars';
import { ActionButton, type Guide } from './ActionButton';
import { actionReason } from './actionReason';
import { Announcer, type Announcement } from './Announcer';
import {
  effectsOf,
  everyoneSafe,
  NO_EFFECTS,
  settled,
  struckHardest,
  touches,
  type Effects,
} from './effects';
import { EndTurnConfirm } from './EndTurnConfirm';
import { FocusFlight, flightOf, type Flight } from './FocusFlight';
import { Guidance } from './Guidance';
import { HowToPlay } from './HowToPlay';
import { LinkLines } from './LinkLines';
import { MissionSummary } from './MissionSummary';
import styles from './MissionScreen.module.css';
import { useLayout } from './useLayout';
import { useMotion } from './useMotion';
import { SceneCard } from './SceneCard';
import { Lesson } from './Lesson';
import { StatusBar } from './StatusBar';
import { useNudge } from './useNudge';
import { useSinglePresses } from './useSinglePresses';

/** The one question or preview that may be open at a time. */
type Pending = { type: 'endTurn' } | { type: 'borrow'; actor: CharacterId; lender: CharacterId };

type MissionScreenProps = {
  initialSession?: SessionState;
  /** Takes the focus on appearing, for when the screen replaces the one the player was on. */
  focusOnMount?: boolean;
  /** Starts with the guided first turns. */
  tutorial?: boolean;
  /** Takes up a mission where it was left. `initialSession` is then where its moves lead. */
  resumed?: Progress | undefined;
  /** Told how far the mission is at the start and after every change, or `null` once it is over. */
  onProgress?: (progress: Progress | null) => void;
};

/** `best` is for the present mission, so that playing it again adds only what it improves on. */
type Tally = { best: number; total: number; gained: number };

/** What the last move did, and which move last touched each scene. */
type Shown = {
  moveCount: number;
  touched: Partial<Record<CharacterId, number>>;
  effects: Effects;
  /** The Focus it cost, on its way. */
  flight: Flight | null;
};

/** What the board shows of a borrow that has yet to be confirmed. */
function previewOf(game: GameState, pending: Pending | null) {
  if (pending?.type !== 'borrow') return null;
  const { actor, lender } = pending;
  const skill = currentStep(game, actor);
  const result = applyAction(game, { type: 'borrow', actor, lender });
  if (skill === null || !result.ok) return null;
  return {
    lender,
    trace: result.state.trace,
    beam: { from: lender, to: actor, skill, preview: true },
  };
}

/** Whose scene has the button for a move, if any does. */
function sceneOf(expects: SessionAction | null | undefined): CharacterId | null {
  return expects?.type === 'play' ? sceneOfMove(expects.action) : null;
}

function sceneOfMove(action: PlayerAction): CharacterId | null {
  if (action.type === 'use' || action.type === 'borrow') return action.actor;
  return action.type === 'cover' ? action.target : null;
}

/** The last move with nothing of it left to play. */
function allSettled(last: Shown): Shown {
  return { ...last, effects: settled(last.effects), flight: null };
}

/** A tutorial card as heard, when the focus is elsewhere. */
function spoken({ title, why, notices }: Card): string {
  return [`${title}.`, why, ...notices.map(({ text }) => text)].join(' ');
}

/** What led here, after one more action. */
function movesAfter(moves: readonly Move[], action: SessionAction): readonly Move[] {
  switch (action.type) {
    case 'undo':
      return moves.slice(0, -1);
    case 'restart':
      return [];
    default:
      return [...moves, action];
  }
}

function focusHeading(scenes: HTMLElement | null): void {
  scenes?.querySelector('h2')?.focus();
}

export function MissionScreen(props: MissionScreenProps): JSX.Element {
  const { initialSession, focusOnMount = false, tutorial = false, resumed, onProgress } = props;
  const [session, dispatch] = useReducer(
    sessionReducer,
    initialSession,
    (initial) => initial ?? createSession(FIRST_CONTACT),
  );
  const [pending, setPending] = useState<Pending | null>(null);
  const [story, setStory] = useState<string | null>(null);
  const [lastTurn, setLastTurn] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<Announcement>({ id: 0, text: '' });
  const [dismissedHints, setDismissedHints] = useState<readonly number[]>([]);
  /** The tutorial step being shown, or `null` once the player is on their own. */
  const [lesson, setLesson] = useState<number | null>(resumed?.lesson ?? (tutorial ? 0 : null));
  /** Everything that led here from the start of the mission. */
  const [moves, setMoves] = useState<readonly Move[]>(resumed?.moves ?? []);
  /** What the last move did, and how many there have been. */
  const [shown, setShown] = useState<Shown>({
    moveCount: 0,
    touched: {},
    effects: NO_EFFECTS,
    flight: null,
  });
  const [stars, setStars] = useState<Tally>({ best: resumed?.best ?? 0, total: 0, gained: 0 });
  const { moving, toggle } = useMotion();
  const layout = useLayout();
  const compact = layout !== 'wide';
  // Turning the device or switching motion redraws the scenes, which must not play the last move again.
  const drawing = `${layout} ${String(moving)}`;
  const [drawn, setDrawn] = useState(drawing);
  if (drawn !== drawing) {
    setDrawn(drawing);
    setShown(allSettled);
  }
  const coachRef = useRef<HTMLDivElement>(null);
  const endTurnRef = useRef<HTMLButtonElement>(null);
  const quietRef = useRef<HTMLButtonElement>(null);
  const syncRef = useRef<HTMLButtonElement>(null);
  const screenRef = useRef<HTMLElement>(null);
  const scenesRef = useRef<HTMLDivElement>(null);
  const forecastId = useId();
  const { game, undoStack } = session;
  /** Whose moves are shown, on a phone. */
  const [selected, setSelected] = useState<CharacterId>(() => mostInDanger(game));
  const over = game.outcome.status !== 'playing';
  const hintTurn = game.turn === 1 || game.turn === 2 ? game.turn : null;
  const ahead = describeForecast(game);
  useSinglePresses(lesson !== null);
  const showHint = lesson === null && hintTurn !== null && !dismissedHints.includes(hintTurn);

  const step = lesson === null ? undefined : TUTORIAL[lesson];
  const asked = sceneOf(step?.expects);
  const stage = stageOf();
  const card = step === undefined ? null : cardFor(step, game, stage);

  function stageOf(): Stage {
    if (pending?.type === 'borrow') return 'confirm';
    if (!compact) return 'card';
    return asked !== null && asked !== selected ? 'tap' : 'tray';
  }

  useEffect(() => {
    if (focusOnMount && !tutorial) focusHeading(scenesRef.current);
  }, [focusOnMount, tutorial]);

  useEffect(() => {
    onProgress?.(over ? null : { mission: game.mission, moves, lesson, best: stars.best });
  }, [onProgress, over, game.mission, moves, lesson, stars.best]);

  useEffect(() => {
    // Every card is read before anything is pressed, so it takes the focus and is read out.
    if (lesson !== null) coachRef.current?.focus({ preventScroll: true });
  }, [lesson]);

  useEffect(() => {
    // Another layout may have no button where the focus was, which drops it to the page.
    if (document.activeElement === document.body) coachRef.current?.focus({ preventScroll: true });
  }, [layout]);

  const preview = previewOf(game, pending);
  // It would grow in the dark during the tutorial.
  const spotlight = compact && lesson === null ? struckHardest(shown.effects.scenes) : null;
  // The tutorial has its own next card to look at, so there the scenes all play at once.
  const replaying = moving && lesson === null && shown.effects.order.length > 0;
  const allSafe = replaying && everyoneSafe(shown.effects);

  useEffect(() => {
    if (!replaying) return undefined;
    const skip = (event: Event) => {
      // A key still held down from ending the turn is not a wish to skip what it did.
      if (event instanceof KeyboardEvent && event.repeat) return;
      setShown(allSettled);
    };
    document.addEventListener('pointerdown', skip);
    document.addEventListener('keydown', skip);
    return () => {
      document.removeEventListener('pointerdown', skip);
      document.removeEventListener('keydown', skip);
    };
  }, [replaying]);

  const guideFor = (action: SessionAction): Guide | undefined => {
    if (step === undefined) return undefined;
    return isExpected(step, action) ? 'target' : 'locked';
  };

  const announce = (text: string) => {
    setAnnouncement(({ id }) => ({ id: id + 1, text }));
  };

  const nudge = useNudge(game, lesson === null && !over && pending === null, (move) => {
    announce(describeSuggestion(game.mission, move));
  });
  const spent = lesson === null && game.focus === 0;
  const markOn = (move: 'quiet' | 'sync' | 'endTurn') => {
    if (nudge === null) return undefined;
    const suggested = nudge.move === 'endTurn' ? nudge.move : nudge.move.type;
    return suggested === move ? 'suggested' : undefined;
  };
  const nudgeOn = (id: CharacterId) =>
    nudge !== null && nudge.move !== 'endTurn' && sceneOfMove(nudge.move) === id
      ? { type: nudge.move.type, count: nudge.count }
      : null;

  /** The Focus a move costs, on its way to whoever or whatever it is for. */
  const flightFor = (action: SessionAction, next: GameState): Flight | null => {
    const spends = Math.max(0, game.focus - next.focus);
    if (!moving || action.type !== 'play' || next.outcome.status !== 'playing') return null;
    const screen = screenRef.current;
    const scene = sceneOfMove(action.action);
    const button = action.action.type === 'sync' ? syncRef : quietRef;
    return flightOf(
      [...(screen?.querySelectorAll('[data-lit]') ?? [])],
      Array.from({ length: spends }, (_, dot) => next.focus + dot),
      scene === null ? button.current : screen?.querySelector(`[data-light="${scene}.person"]`),
    );
  };

  /** Announces what a move did and, in the tutorial, goes on to the next card. */
  const announceMove = (action: SessionAction, result: string) => {
    announce(result);
    if (lesson !== null && step !== undefined && isExpected(step, action)) setLesson(lesson + 1);
  };

  const nextLesson = () => {
    if (lesson === null) return;
    if (lesson + 1 === TUTORIAL.length) {
      leaveTutorial();
      return;
    }
    setLesson(lesson + 1);
  };
  const leaveTutorial = () => {
    flushSync(() => {
      setPending(null);
      setLesson(null);
    });
    focusHeading(scenesRef.current);
  };

  const reportTurn = (next: GameState) => {
    // The summary takes the focus and says how the mission ended, so it is not said twice.
    const result = next.outcome.status === 'playing' ? describeTurn(game, next) : null;
    setLastTurn(result);
    // The second hint appears with turn 2, so it is read along with that turn's news.
    const newHint = lesson === null && next.turn === 2 && !dismissedHints.includes(2);
    announceMove(
      { type: 'endTurn' },
      [result, newHint && HINTS[2]].filter((text) => typeof text === 'string').join(' '),
    );
  };

  const rate = (won: GameState) => {
    const rating = describeRating(won);
    if (rating === null) return;
    const gained = Math.max(0, rating.stars - stars.best);
    // What this page has counted stands in for a browser that keeps nothing.
    const total = Math.max(addStars(gained), stars.total + gained);
    setStars({ best: stars.best + gained, total, gained });
  };

  // Any move closes an open question or preview.
  const send = (action: SessionAction) => {
    setPending(null);
    // The reducer is pure, so it can say what the move will do before React applies it.
    const next = sessionReducer(session, action).game;
    if (!over) rate(next);
    dispatch(action);
    setMoves((before) => movesAfter(before, action));
    // A new turn opens on whoever needs help first.
    if (action.type === 'endTurn' || action.type === 'restart') setSelected(mostInDanger(next));
    // Whoever made the move stays in hand if the device is then turned.
    else setSelected(sceneOf(action) ?? selected);
    const effects = effectsOf(game, action, next);
    // Measured before anything moves.
    const flight = flightFor(action, next);
    setShown(({ moveCount, touched }) => ({
      moveCount: moveCount + 1,
      touched: CHARACTER_IDS.reduce(
        (all, id) => (touches(effects, id) ? { ...all, [id]: moveCount + 1 } : all),
        touched,
      ),
      effects,
      flight,
    }));
    switch (action.type) {
      case 'play': {
        const line = storyFor(game, action.action);
        if (line !== null) setStory(line);
        announceMove(action, describeMove(game, action.action, next));
        return;
      }
      case 'endTurn':
        setStory(null);
        reportTurn(next);
        return;
      case 'undo':
        setStory(null);
        announce(describeUndo(next));
        return;
      case 'restart':
        setStory(null);
        setLastTurn(null);
        if (action.mission !== game.mission) setStars((last) => ({ ...last, best: 0 }));
        announce('');
    }
  };
  const play = (action: PlayerAction) => {
    send({ type: 'play', action });
  };

  const requestEndTurn = () => {
    if (game.focus === game.mission.focusPerTurn) setPending({ type: 'endTurn' });
    else send({ type: 'endTurn' });
  };
  const answerEndTurn = (end: boolean) => {
    // The panel must be gone before focus moves, or removing it would drop focus again.
    flushSync(() => {
      if (end) send({ type: 'endTurn' });
      else setPending(null);
    });
    endTurnRef.current?.focus();
  };

  const closePreview = () => {
    setPending(null);
  };

  const startOver = (mission: MissionDef) => {
    // The new board must be on screen before its first heading can take the focus.
    flushSync(() => {
      send({ type: 'restart', mission });
      setDismissedHints([]);
    });
    focusHeading(scenesRef.current);
  };

  const motionSwitch = (
    <button
      type="button"
      role="switch"
      aria-checked={moving}
      className={`with-icon ${styles.motion ?? ''}`}
      onClick={toggle}
    >
      <Icon name={moving ? 'motion' : 'still'} />
      <span>
        Motion<span aria-hidden="true">{moving ? ' on' : ' off'}</span>
      </span>
    </button>
  );

  return (
    <main
      ref={screenRef}
      className={styles.screen}
      data-layout={layout}
      data-over={over}
      data-motion={moving}
      data-tutorial={step !== undefined}
    >
      <header className={styles.header}>
        <div className={styles.titles}>
          <h1 className={styles.title}>
            <Logo />
            <span className={styles.name}>{game.mission.title}</span>
          </h1>
          {/* Escape should close only the help, so no preview or question stays open under it. */}
          <div
            className={styles.controls}
            data-light="help"
            // In the dark, until the tutorial's last card points here.
            inert={card !== null && !card.notices.some(({ light }) => light === 'help')}
          >
            <HowToPlay
              mission={game.mission}
              onOpen={closePreview}
              settings={compact ? motionSwitch : undefined}
            />
            {!compact && motionSwitch}
          </div>
        </div>
        <StatusBar
          game={game}
          previewTrace={preview?.trace ?? null}
          quietMove={shown.effects.quiet ? shown.moveCount : null}
        />
      </header>
      {over ? (
        <MissionSummary game={game} stars={stars} onStart={startOver} />
      ) : (
        <>
          {lesson !== null && step !== undefined && card !== null && (
            <Lesson
              index={lesson}
              turn={game.turn}
              card={card}
              asks={step.expects !== null}
              onNext={nextLesson}
              onSkip={leaveTutorial}
              coachRef={coachRef}
            />
          )}
          <Guidance
            // A phone has room for one of them, and the news is on the scenes too.
            story={story ?? (compact && showHint ? null : lastTurn)}
            hint={showHint ? HINTS[hintTurn] : null}
            onDismissHint={() => {
              if (hintTurn !== null) setDismissedHints([...dismissedHints, hintTurn]);
            }}
          />
          <div
            ref={scenesRef}
            data-board
            data-paid={shown.flight !== null}
            data-safe={allSafe}
            className={styles.scenes}
          >
            {CHARACTER_IDS.map((id) => (
              <SceneCard
                key={id}
                game={game}
                id={id}
                selected={compact ? selected === id : null}
                onSelect={() => {
                  setPending(null);
                  setSelected(id);
                  if (step !== undefined) announce(`${cardFor(step, game, 'tray').title}.`);
                }}
                spotlight={spotlight === id}
                pointed={stage === 'tap' && asked === id}
                guided={step !== undefined}
                effect={shown.effects.scenes[id]}
                move={shown.effects.moves[id]}
                moveCount={shown.touched[id] ?? 0}
                beat={replaying ? shown.effects.order.indexOf(id) : undefined}
                nudge={nudgeOn(id)}
                hunterArrives={shown.effects.hunterTo === id}
                shieldRises={shown.effects.shieldOn === id}
                aboutToLend={preview?.lender === id}
                guideFor={(action) => guideFor({ type: 'play', action })}
                onPlay={play}
                previewLender={
                  pending?.type === 'borrow' && pending.actor === id ? pending.lender : null
                }
                onPreview={(lender) => {
                  setSelected(id);
                  setPending({ type: 'borrow', actor: id, lender });
                  // The preview takes their place, and cancelling it must not play them again.
                  setShown((last) => ({ ...last, effects: NO_EFFECTS, flight: null }));
                  if (step !== undefined) announce(spoken(cardFor(step, game, 'confirm')));
                }}
                onClosePreview={closePreview}
                onBlocked={announce}
              />
            ))}
            <LinkLines
              game={game}
              beam={preview?.beam ?? shown.effects.beam}
              syncing={shown.effects.moves.awa === 'sync'}
            />
            {allSafe && (
              // The turn's news says it in words that stay.
              <p
                key={shown.moveCount}
                aria-hidden="true"
                data-drawing="safe"
                className={styles.safe}
              >
                <Icon name="shield" />
                {ALL_SAFE}
              </p>
            )}
          </div>
          <p
            id={forecastId}
            className={styles.forecast}
            data-loses={ahead.loses}
            data-urgent={spent && ahead.loses}
            data-asking={pending?.type ?? false}
            data-light="forecast"
          >
            {ahead.hurt.map((id) => (
              <Person key={id} id={id} skill={game.mission.characters[id].skill} crop="face" />
            ))}
            {ahead.text}
          </p>
          <div className={styles.actions} data-asking={pending?.type ?? false}>
            <div className={`${styles.group ?? ''} ${styles.tools ?? ''}`}>
              <ActionButton
                ref={quietRef}
                label="Go quiet"
                mark={markOn('quiet')}
                visual={<Icon name="quiet" />}
                figure={`-${String(game.mission.quietTrace)}%`}
                reason={actionReason(game, { type: 'quiet' })}
                effect={EFFECTS.quiet(game.mission)}
                guide={guideFor({ type: 'play', action: { type: 'quiet' } })}
                onBlocked={announce}
                onActivate={() => {
                  play({ type: 'quiet' });
                }}
              />
              <ActionButton
                ref={syncRef}
                label="Sync"
                mark={markOn('sync')}
                visual={<Icon name="sync" />}
                figure={`+${String(game.mission.syncTrace)}%`}
                reason={actionReason(game, { type: 'sync' })}
                effect={EFFECTS.sync(game.mission)}
                guide={guideFor({ type: 'play', action: { type: 'sync' } })}
                onBlocked={announce}
                onActivate={() => {
                  play({ type: 'sync' });
                }}
              />
            </div>
            <div className={styles.group}>
              <ActionButton
                label="Undo"
                visual={<Icon name="undo" />}
                reason={undoStack.length === 0 ? 'Nothing to undo.' : null}
                guide={guideFor({ type: 'undo' })}
                onBlocked={announce}
                onActivate={() => {
                  send({ type: 'undo' });
                }}
              />
              <ActionButton
                ref={endTurnRef}
                label="End turn"
                mark={spent && !ahead.loses ? 'ready' : markOn('endTurn')}
                visual={<Icon name="endTurn" />}
                reason={null}
                describedBy={forecastId}
                guide={guideFor({ type: 'endTurn' })}
                onBlocked={announce}
                onActivate={requestEndTurn}
              />
            </div>
            {pending?.type === 'endTurn' && (
              <EndTurnConfirm
                onConfirm={() => {
                  answerEndTurn(true);
                }}
                onCancel={() => {
                  answerEndTurn(false);
                }}
              />
            )}
          </div>
        </>
      )}
      {shown.flight !== null && <FocusFlight key={shown.moveCount} flight={shown.flight} />}
      <Announcer announcement={announcement} />
    </main>
  );
}
