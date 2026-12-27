import { useEffect, useRef, type JSX } from 'react';
import { briefing } from '../content/copy';
import type { MissionDef } from '../rules/types';
import styles from './Briefing.module.css';

type BriefingProps = {
  mission: MissionDef;
  onBegin: (withTutorial: boolean) => void;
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
      <div className={styles.choices}>
        <button
          type="button"
          className={styles.primary}
          onClick={() => {
            onBegin(true);
          }}
        >
          Start tutorial
        </button>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => {
            onBegin(false);
          }}
        >
          Play without it
        </button>
      </div>
    </main>
  );
}
