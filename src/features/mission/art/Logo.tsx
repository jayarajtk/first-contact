import type { JSX } from 'react';
import styles from './Logo.module.css';

/** Four people in their skill colours, meeting at one light. `public/favicon.svg` is the same. */
export function Logo(): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={styles.logo} data-drawing="logo">
      <path d="M32 5L43 21 32 29 21 21z" className={styles.treat} />
      <path d="M59 32L43 43 35 32 43 21z" className={styles.fight} />
      <path d="M32 59L21 43 32 35 43 43z" className={styles.slip} />
      <path d="M5 32L21 21 29 32 21 43z" className={styles.hack} />
      <path
        d="M32 5L43 21 32 29zM59 32L43 43 35 32zM32 59L21 43 32 35zM5 32L21 21 29 32z"
        className={styles.shade}
      />
      <path d="M32 23l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" className={styles.light} />
    </svg>
  );
}
