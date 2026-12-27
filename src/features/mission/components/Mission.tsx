import { useState, type JSX } from 'react';
import { FIRST_CONTACT } from '../rules/firstContact';
import { Briefing } from './Briefing';
import { MissionScreen } from './MissionScreen';

/** The briefing, then the mission. Playing again stays in the mission, without the tutorial. */
export function Mission({ skipBriefing = false }: { skipBriefing?: boolean }): JSX.Element {
  const [stage, setStage] = useState<'briefing' | 'tutorial' | 'mission'>(
    skipBriefing ? 'mission' : 'briefing',
  );

  // The mission replaces the button that was pressed, or the error screen, so it takes the focus.
  if (stage !== 'briefing') return <MissionScreen focusOnMount tutorial={stage === 'tutorial'} />;
  return (
    <Briefing
      mission={FIRST_CONTACT}
      onBegin={(withTutorial) => {
        setStage(withTutorial ? 'tutorial' : 'mission');
      }}
    />
  );
}
