import { useReducer, useRef, useState, type JSX } from 'react';
import { flushSync } from 'react-dom';
import type { PlayerAction } from '../rules/applyAction';
import { FIRST_CONTACT } from '../rules/firstContact';
import { CHARACTER_IDS, type GameState } from '../rules/types';
import {
  createSession,
  sessionReducer,
  type SessionAction,
  type SessionState,
} from '../session/sessionReducer';
import { ActionButton } from './ActionButton';
import { actionReason } from './actionReason';
import { EndTurnConfirm } from './EndTurnConfirm';
import styles from './MissionScreen.module.css';
import { SceneCard } from './SceneCard';
import { StatusBar } from './StatusBar';

export function MissionScreen({ initialSession }: { initialSession?: SessionState }): JSX.Element {
  const [session, dispatch] = useReducer(
    sessionReducer,
    initialSession,
    (initial) => initial ?? createSession(FIRST_CONTACT),
  );
  const [confirming, setConfirming] = useState(false);
  const endTurnRef = useRef<HTMLButtonElement>(null);
  const { game, undoStack } = session;

  // Any move answers an open end-turn question.
  const send = (action: SessionAction) => {
    setConfirming(false);
    dispatch(action);
  };
  const play = (action: PlayerAction) => {
    send({ type: 'play', action });
  };

  const requestEndTurn = () => {
    if (game.focus === game.mission.focusPerTurn) setConfirming(true);
    else send({ type: 'endTurn' });
  };
  const answerEndTurn = (end: boolean) => {
    // The panel must be gone before focus moves, or removing it would drop focus again.
    flushSync(() => {
      if (end) send({ type: 'endTurn' });
      else setConfirming(false);
    });
    endTurnRef.current?.focus();
  };

  const outcome = outcomeLine(game);

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{game.mission.title}</h1>
      <StatusBar game={game} />
      {outcome !== null && <p className={styles.outcome}>{outcome}</p>}
      <div className={styles.scenes}>
        {CHARACTER_IDS.map((id) => (
          <SceneCard key={id} game={game} id={id} onPlay={play} />
        ))}
      </div>
      <div className={styles.actions}>
        <div className={styles.group}>
          <ActionButton
            label="Go quiet"
            reason={actionReason(game, { type: 'quiet' })}
            onActivate={() => {
              play({ type: 'quiet' });
            }}
          />
          <ActionButton
            label="Sync"
            reason={actionReason(game, { type: 'sync' })}
            onActivate={() => {
              play({ type: 'sync' });
            }}
          />
        </div>
        <div className={styles.group}>
          <ActionButton
            label="Undo"
            reason={undoStack.length === 0 ? 'Nothing to undo.' : null}
            onActivate={() => {
              send({ type: 'undo' });
            }}
          />
          <ActionButton
            ref={endTurnRef}
            label="End turn"
            reason={game.outcome.status === 'playing' ? null : 'The mission is over.'}
            onActivate={requestEndTurn}
          />
        </div>
      </div>
      {confirming && (
        <EndTurnConfirm
          onConfirm={() => {
            answerEndTurn(true);
          }}
          onCancel={() => {
            answerEndTurn(false);
          }}
        />
      )}
    </main>
  );
}

function outcomeLine({ outcome, mission }: GameState): string | null {
  switch (outcome.status) {
    case 'playing':
      return null;
    case 'won':
      return 'Mission won.';
    case 'lost': {
      if (outcome.reason === 'trace') {
        return `Mission lost: the trace reached ${String(mission.lossAt)}%.`;
      }
      const names = outcome.captured.map((id) => mission.characters[id].name);
      const verb = names.length === 1 ? 'was' : 'were';
      return `Mission lost: ${new Intl.ListFormat('en').format(names)} ${verb} captured.`;
    }
  }
}
