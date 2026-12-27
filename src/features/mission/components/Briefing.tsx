import { useEffect, useRef, type JSX } from 'react';
import { briefing } from '../content/copy';
import type { MissionDef } from '../rules/types';
import styles from './Briefing.module.css';

type BriefingProps = {
  mission: MissionDef;
  onBegin: () => void;
};

/** The story, the goal and the ways to lose, before turn 1. */
export function Briefing({ mission, onBegin }: BriefingProps): JSX.Element {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className={styles.briefing}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        {mission.title}
      </h1>
      {briefing(mission).map((paragraph) => (
        <p key={paragraph} className={styles.text}>
          {paragraph}
        </p>
      ))}
      <button type="button" className={styles.begin} onClick={onBegin}>
        Begin
      </button>
    </main>
  );
}
