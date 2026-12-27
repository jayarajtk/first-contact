import { useState, type JSX } from 'react';
import { FIRST_CONTACT } from '../rules/firstContact';
import { randomMission } from '../rules/randomMission';
import type { MissionDef } from '../rules/types';
import { createSession } from '../session/sessionReducer';
import { Briefing } from './Briefing';
import { MissionScreen } from './MissionScreen';

type Start = { mission: MissionDef; tutorial: boolean };

/** The tutorial's moves only fit First Contact. Every other game is a new mission. */
const startOf = (tutorial: boolean): Start => ({
  mission: tutorial ? FIRST_CONTACT : randomMission(null),
  tutorial,
});

/** The briefing, then one mission after another, without the briefing or the tutorial again. */
export function Mission({ skipBriefing = false }: { skipBriefing?: boolean }): JSX.Element {
  const [start, setStart] = useState<Start | null>(() => (skipBriefing ? startOf(false) : null));

  if (start === null) {
    return (
      <Briefing
        mission={FIRST_CONTACT}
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
      initialSession={createSession(start.mission)}
    />
  );
}
