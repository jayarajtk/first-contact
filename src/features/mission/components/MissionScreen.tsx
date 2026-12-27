import { useEffect, useReducer, useRef, useState, type JSX } from 'react';
import { flushSync } from 'react-dom';
import { borrowLine, describeSync, describeTurn, HINTS, SYNC_LINE } from '../content/copy';
import type { PlayerAction } from '../rules/applyAction';
import { currentStep } from '../rules/createGame';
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
import { Hint } from './Hint';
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
  const [announcement, setAnnouncement] = useState<Announcement>({ id: 0, text: '' });
  const [dismissedHints, setDismissedHints] = useState<readonly number[]>([]);
  const endTurnRef = useRef<HTMLButtonElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const scenesRef = useRef<HTMLDivElement>(null);
  const { game, undoStack } = session;
  const over = game.outcome.status !== 'playing';
  const hintTurn = game.turn === 1 || game.turn === 2 ? game.turn : null;
  const showHint = hintTurn !== null && !dismissedHints.includes(hintTurn);

  useEffect(() => {
    if (focusOnMount) focusHeading(scenesRef.current);
  }, [focusOnMount]);

  const announce = (text: string) => {
    setAnnouncement(({ id }) => ({ id: id + 1, text }));
  };

  // The second hint appears with turn 2, so it is read along with that turn's news.
  const turnResult = (next: GameState): string => {
    // The summary takes the focus and says how the mission ended, so it is not said twice.
    if (next.outcome.status !== 'playing') return '';
    const result = describeTurn(game, next);
    const newHint = next.turn === 2 && !dismissedHints.includes(2);
    return newHint ? `${result} ${HINTS[2]}` : result;
  };

  // Any move closes an open question or preview.
  const send = (action: SessionAction) => {
    setPending(null);
    // The reducer is pure, so it can say what the move will do before React applies it.
    const next = sessionReducer(session, action).game;
    dispatch(action);
    if (action.type !== 'play') {
      setStory(null);
      announce(action.type === 'endTurn' ? turnResult(next) : '');
      return;
    }

    let line: string | null = null;
    let heard = '';
    if (action.action.type === 'borrow') {
      const { actor } = action.action;
      const skill = currentStep(game, actor);
      if (skill !== null) {
        line = borrowLine(actor, skill);
        heard = line;
      }
    }
    if (action.action.type === 'sync') {
      line = SYNC_LINE;
      heard = describeSync(game, next);
    }
    // The summary shows the winning move's story, so an older one must not stand in for it.
    if (line !== null || next.outcome.status === 'won') setStory(line);
    announce(heard);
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
          <div
            ref={guideRef}
            role="group"
            aria-label="Guidance"
            tabIndex={-1}
            className={styles.guide}
          >
            {story !== null && <p className={styles.story}>{story}</p>}
            {showHint && (
              <Hint
                text={HINTS[hintTurn]}
                onDismiss={() => {
                  // The button is about to go, so its strip keeps the focus.
                  guideRef.current?.focus();
                  setDismissedHints([...dismissedHints, hintTurn]);
                }}
              />
            )}
          </div>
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
          <div className={styles.actions}>
            <div className={styles.group}>
              <ActionButton
                label="Go quiet"
                reason={actionReason(game, { type: 'quiet' })}
                onBlocked={announce}
                onActivate={() => {
                  play({ type: 'quiet' });
                }}
              />
              <ActionButton
                label="Sync"
                reason={actionReason(game, { type: 'sync' })}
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
                onBlocked={announce}
                onActivate={requestEndTurn}
              />
            </div>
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
        </>
      )}
      <Announcer announcement={announcement} />
    </main>
  );
}
