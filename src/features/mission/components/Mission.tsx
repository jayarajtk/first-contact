import { useState, type JSX } from 'react';
import { FIRST_CONTACT } from '../rules/firstContact';
import { randomMission } from '../rules/randomMission';
import {
  forgetMission,
  readMission,
  saveMission,
  type Progress,
  type SavedMission,
} from '../session/savedMission';
import { createSession, type SessionState } from '../session/sessionReducer';
import { Briefing } from './Briefing';
import { MissionScreen } from './MissionScreen';

type Start = { session: SessionState; tutorial: boolean; resumed?: Progress };

/** The tutorial's moves only fit First Contact. Every other game is a new mission. */
const startOf = (tutorial: boolean): Start => ({
  session: createSession(tutorial ? FIRST_CONTACT : randomMission(null)),
  tutorial,
});

const resume = ({ session, ...resumed }: SavedMission): Start => ({
  session,
  tutorial: resumed.lesson !== null,
  resumed,
});

function keep(progress: Progress | null): void {
  if (progress === null) forgetMission();
  else saveMission(progress);
}

/**
 * The briefing, then one mission after another, without the briefing or the tutorial again. A mission
 * left unfinished when the page was closed or refreshed can be continued from the briefing.
 */
export function Mission({ skipBriefing = false }: { skipBriefing?: boolean }): JSX.Element {
  const [start, setStart] = useState<Start | null>(() => (skipBriefing ? startOf(false) : null));
  const [saved] = useState(() => (skipBriefing ? null : readMission()));

  if (start === null) {
    return (
      <Briefing
        mission={FIRST_CONTACT}
        savedTurn={saved?.session.game.turn ?? null}
        onContinue={() => {
          if (saved !== null) setStart(resume(saved));
        }}
        onBegin={(withTutorial) => {
          setStart(startOf(withTutorial));
        }}
      />
    );
  }
  // The mission replaces the button that was pressed, or the error screen, so it takes the focus.
  return (
    <MissionScreen
      focusOnMount
      tutorial={start.tutorial}
      initialSession={start.session}
      resumed={start.resumed}
      onProgress={keep}
    />
  );
}
