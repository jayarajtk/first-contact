import { useEffect, useId, useReducer, useRef, useState, type JSX } from 'react';
import { flushSync } from 'react-dom';
import {
  describeForecast,
  describeMove,
  describeTurn,
  describeUndo,
  EFFECTS,
  HINTS,
  storyFor,
} from '../content/copy';
import type { PlayerAction } from '../rules/applyAction';
import { FIRST_CONTACT } from '../rules/firstContact';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import {
  createSession,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from '../session/sessionReducer';
import { ActionButton } from './ActionButton';
import { actionReason } from './actionReason';
import { Announcer, type Announcement } from './Announcer';
import { EndTurnConfirm } from './EndTurnConfirm';
import { Guidance } from './Guidance';
import { LinkLines } from './LinkLines';
import { MissionSummary } from './MissionSummary';
import styles from './MissionScreen.module.css';
import { SceneCard } from './SceneCard';
import { StatusBar } from './StatusBar';

/** The one question or preview that may be open at a time. */
type Pending = { type: 'endTurn' } | { type: 'borrow'; actor: CharacterId; lender: CharacterId };

type MissionScreenProps = {
  initialSession?: SessionState;
  /** Takes the focus on appearing, for when the screen replaces the one the player was on. */
  focusOnMount?: boolean;
};

function focusHeading(scenes: HTMLElement | null): void {
  scenes?.querySelector('h2')?.focus();
}

export function MissionScreen(props: MissionScreenProps): JSX.Element {
  const { initialSession, focusOnMount = false } = props;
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
  const endTurnRef = useRef<HTMLButtonElement>(null);
  const scenesRef = useRef<HTMLDivElement>(null);
  const forecastId = useId();
  const { game, undoStack } = session;
  const over = game.outcome.status !== 'playing';
  const hintTurn = game.turn === 1 || game.turn === 2 ? game.turn : null;
  const ahead = describeForecast(game);
  const showHint = hintTurn !== null && !dismissedHints.includes(hintTurn);

  useEffect(() => {
    if (focusOnMount) focusHeading(scenesRef.current);
  }, [focusOnMount]);

  const announce = (text: string) => {
    setAnnouncement(({ id }) => ({ id: id + 1, text }));
  };

  const reportTurn = (next: GameState) => {
    // The summary takes the focus and says how the mission ended, so it is not said twice.
    const result = next.outcome.status === 'playing' ? describeTurn(game, next) : null;
    setLastTurn(result);
    // The second hint appears with turn 2, so it is read along with that turn's news.
    const newHint = next.turn === 2 && !dismissedHints.includes(2);
    announce([result, newHint && HINTS[2]].filter((text) => typeof text === 'string').join(' '));
  };

  // Any move closes an open question or preview.
  const send = (action: SessionAction) => {
    setPending(null);
    // The reducer is pure, so it can say what the move will do before React applies it.
    const next = sessionReducer(session, action).game;
    dispatch(action);
    switch (action.type) {
      case 'play': {
        const line = storyFor(game, action.action);
        // The summary shows the winning move's story, so an older one must not stand in for it.
        if (line !== null || next.outcome.status === 'won') setStory(line);
        announce(describeMove(game, action.action, next));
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

  const playAgain = () => {
    // The new board must be on screen before its first heading can take the focus.
    flushSync(() => {
      send({ type: 'restart' });
      setDismissedHints([]);
    });
    focusHeading(scenesRef.current);
  };

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>{game.mission.title}</h1>
        <StatusBar game={game} />
      </header>
      {over ? (
        <MissionSummary game={game} story={story} onRestart={playAgain} />
      ) : (
        <>
          <Guidance
            story={story ?? lastTurn}
            hint={showHint ? HINTS[hintTurn] : null}
            onDismissHint={() => {
              if (hintTurn !== null) setDismissedHints([...dismissedHints, hintTurn]);
            }}
          />
          <div ref={scenesRef} className={styles.scenes}>
            {CHARACTER_IDS.map((id) => (
              <SceneCard
                key={id}
                game={game}
                id={id}
                onPlay={play}
                previewLender={
                  pending?.type === 'borrow' && pending.actor === id ? pending.lender : null
                }
                onPreview={(lender) => {
                  setPending({ type: 'borrow', actor: id, lender });
                }}
                onClosePreview={closePreview}
                onBlocked={announce}
              />
            ))}
            <LinkLines game={game} />
          </div>
          <p id={forecastId} className={styles.forecast} data-loses={ahead.loses}>
            {ahead.text}
          </p>
          <div className={styles.actions} data-asking={pending?.type === 'endTurn'}>
            <div className={`${styles.group ?? ''} ${styles.tools ?? ''}`}>
              <ActionButton
                label="Go quiet"
                reason={actionReason(game, { type: 'quiet' })}
                effect={EFFECTS.quiet(game.mission)}
                onBlocked={announce}
                onActivate={() => {
                  play({ type: 'quiet' });
                }}
              />
              <ActionButton
                label="Sync"
                reason={actionReason(game, { type: 'sync' })}
                effect={EFFECTS.sync(game.mission)}
                onBlocked={announce}
                onActivate={() => {
                  play({ type: 'sync' });
                }}
              />
            </div>
            <div className={styles.group}>
              <ActionButton
                label="Undo"
                reason={undoStack.length === 0 ? 'Nothing to undo.' : null}
                onBlocked={announce}
                onActivate={() => {
                  send({ type: 'undo' });
                }}
              />
              <ActionButton
                ref={endTurnRef}
                label="End turn"
                reason={null}
                describedBy={forecastId}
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
      <Announcer announcement={announcement} />
    </main>
  );
}
