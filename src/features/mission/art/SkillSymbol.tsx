import type { JSX } from 'react';
import type { Skill } from '../rules/types';
import styles from './SkillSymbol.module.css';

type SkillSymbolProps = {
  skill: Skill;
  size: 'large' | 'small';
};

/** The marks on each skill's disc, in a 24 by 24 view. */
const MARKS: Record<Skill, JSX.Element> = {
  // A fist, knuckles up.
  fight: (
    <>
      <path d="M5.6 11.4V8a1.5 1.5 0 0 1 3 0V7a1.5 1.5 0 0 1 3 0v-.2a1.5 1.5 0 0 1 3 0v.7a1.5 1.5 0 0 1 3 0V13a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" />
      <path
        d="M8.7 7.8v3.4M11.7 7v4.2M14.7 7.4v3.8M6 12.6h6.4a1.4 1.4 0 0 1 0 2.8H10"
        className={styles.cut}
      />
    </>
  ),
  // A medical cross.
  treat: <path d="M9.7 5.4h4.6v4.3h4.3v4.6h-4.3v4.3H9.7v-4.3H5.4V9.7h4.3z" />,
  // Someone running.
  slip: (
    <>
      <circle cx="15" cy="5.9" r="2" />
      <path
        d="M13 9l-2.6 4.4 3.4 2-1 3.6M10.4 13.4l-2 3.1H5M13 9L9.2 9.2 7.4 12M13.2 9.2l2.2 2.6h2.8"
        className={styles.stroke}
      />
    </>
  ),
  // The keys of a keypad.
  hack: (
    <path d="M6 6h3v3H6zM10.5 6h3v3h-3zM15 6h3v3h-3zM6 10.5h3v3H6zM10.5 10.5h3v3h-3zM15 10.5h3v3h-3zM6 15h3v3H6zM10.5 15h7.5v3h-7.5z" />
  ),
};

/** A skill as a mark on a disc of its colour. Its name must always be beside it. */
export function SkillSymbol({ skill, size }: SkillSymbolProps): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={styles.symbol}
      data-skill={skill}
      data-size={size}
    >
      <circle cx="12" cy="12" r="11.5" className={styles.disc} />
      <g className={styles.mark}>{MARKS[skill]}</g>
    </svg>
  );
}
