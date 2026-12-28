import { useEffect, useRef, type JSX } from 'react';
import { Backdrop } from '../art/Backdrop';
import { Icon } from '../art/Icon';
import { Logo } from '../art/Logo';
import { Person } from '../art/Person';
import { SkillSymbol } from '../art/SkillSymbol';
import { briefing } from '../content/copy';
import { skillName } from '../rules/applyAction';
import { CHARACTER_IDS, type MissionDef } from '../rules/types';
import styles from './Briefing.module.css';

type BriefingProps = {
  mission: MissionDef;
  /** The turn an unfinished mission has reached, or `null` if there is none. */
  savedTurn?: number | null;
  onContinue?: () => void;
  onBegin: (withTutorial: boolean) => void;
};

/** The story, the goal and the ways to lose, before turn 1. */
export function Briefing(props: BriefingProps): JSX.Element {
  const { mission, savedTurn = null, onContinue, onBegin } = props;
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className={styles.briefing}>
      <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
        <Logo />
        {mission.title}
      </h1>
      {briefing(mission).map((paragraph) => (
        <p key={paragraph} className={styles.text}>
          {paragraph}
        </p>
      ))}
      <ul className={styles.cast}>
        {CHARACTER_IDS.map((id) => {
          const { name, city, skill, crisis } = mission.characters[id];
          return (
            <li key={id} className={styles.member} data-skill={skill}>
              <div className={styles.picture}>
                <Backdrop crisis={crisis} />
                <Person id={id} skill={skill} crop="body" />
              </div>
              <span className={styles.name}>{`${name}, ${city}`}</span>{' '}
              <span className={styles.skill}>
                <SkillSymbol skill={skill} size="small" />
                {skillName(skill)}
              </span>
            </li>
          );
        })}
      </ul>
      <div className={styles.choices}>
        {savedTurn !== null && (
          <button
            type="button"
            className={`with-icon ${styles.primary ?? ''} ${styles.saved ?? ''}`}
            onClick={onContinue}
          >
            <Icon name="play" />
            Continue from turn {savedTurn}
          </button>
        )}
        <button
          type="button"
          className={`with-icon ${(savedTurn === null ? styles.primary : styles.secondary) ?? ''}`}
          onClick={() => {
            onBegin(true);
          }}
        >
          <Icon name="learn" />
          Start tutorial
        </button>
        <button
          type="button"
          className={`with-icon ${styles.secondary ?? ''}`}
          onClick={() => {
            onBegin(false);
          }}
        >
          <Icon name={savedTurn === null ? 'play' : 'shuffle'} />
          {savedTurn === null ? 'Play without it' : 'New mission'}
        </button>
      </div>
    </main>
  );
}
