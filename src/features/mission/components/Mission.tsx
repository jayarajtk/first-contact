import { useState, type JSX } from 'react';
import { FIRST_CONTACT } from '../rules/firstContact';
import { Briefing } from './Briefing';
import { MissionScreen } from './MissionScreen';

/** The briefing, then the mission. Playing again stays in the mission. */
export function Mission({ skipBriefing = false }: { skipBriefing?: boolean }): JSX.Element {
  const [briefed, setBriefed] = useState(skipBriefing);

  // The mission replaces the button that was pressed, or the error screen, so it takes the focus.
  if (briefed) return <MissionScreen focusOnMount />;
  return (
    <Briefing
      mission={FIRST_CONTACT}
      onBegin={() => {
        setBriefed(true);
      }}
    />
  );
}
