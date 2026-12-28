import type { JSX } from 'react';
import type { CharacterId, Skill } from '../rules/types';
import styles from './Person.module.css';

type PersonProps = {
  id: CharacterId;
  /** Colours the outfit. */
  skill: Skill;
  crop: 'body' | 'face';
};

type Look = {
  skin: string;
  trousers: string;
  /** Drawn over the head. */
  head: JSX.Element;
  /** Drawn over the body. */
  extra: JSX.Element;
  arms: JSX.Element;
};

const ARMS_DOWN = (
  <>
    <path d="M18 42L9 71l6 2 8-19z" className={styles.outfit} />
    <path d="M46 42l9 29-6 2-8-19z" className={styles.outfit} />
    <path d="M46 42l9 29-6 2-8-19z" className={styles.shade} />
  </>
);

const LOOKS: Record<CharacterId, Look> = {
  awa: {
    skin: '#8a5a3c',
    trousers: '#e9f6ff',
    head: (
      <>
        <circle cx="32" cy="-1" r="6" fill="#1e1612" />
        <path d="M20 17l2-11 10-5 10 5 2 11-6-6H26z" fill="#1e1612" />
      </>
    ),
    arms: ARMS_DOWN,
    extra: (
      <>
        <path d="M20 80l-4 22h32l-4-22z" className={styles.outfit} />
        <path d="M32 80h12l4 22H32z" className={styles.shade} />
        <path d="M30 48h4v5h5v4h-5v5h-4v-5h-5v-4h5z" fill="#ffffff" />
        <path d="M46 72h18v14H46z" fill="#ffffff" />
        <path d="M53.5 75h3v2.5H59v3h-2.5V83h-3v-2.5H51v-3h2.5z" fill="#1f5f86" />
      </>
    ),
  },
  kai: {
    skin: '#f0c39a',
    trousers: '#2a2f45',
    head: (
      <>
        <path d="M19 16l1-10 6 2 4-7 5 6 8-3 2 12-7-5H26z" fill="#20202a" />
        <path d="M21 13h22v4H21z" className={styles.outfit} />
      </>
    ),
    // Both fists up.
    arms: (
      <>
        <path d="M18 42L6 57l6 7 10-9z" className={styles.outfit} />
        <path d="M46 42l12 15-6 7-10-9z" className={styles.outfit} />
        <path d="M46 42l12 15-6 7-10-9z" className={styles.shade} />
        <path d="M6 57l6-17 7 2-7 22z" fill="#f0c39a" />
        <path d="M58 57l-6-17-7 2 7 22z" fill="#cf9f78" />
        <circle cx="16" cy="39" r="6" fill="#ffffff" />
        <circle cx="48" cy="39" r="6" fill="#d9dfe8" />
      </>
    ),
    extra: <path d="M20 74h24v5H20z" fill="#ffffff" />,
  },
  luz: {
    skin: '#c98c62',
    trousers: '#3a3048',
    head: (
      <>
        <path
          d="M32 0l15 10v18l-9 9H26l-9-9V10zM32 8L23 14v10l5 7h8l5-7V14z"
          fillRule="evenodd"
          className={styles.outfit}
        />
        <path d="M32 0l15 10v18l-9 9h-2l5-13V14l-9-6z" className={styles.shade} />
      </>
    ),
    arms: ARMS_DOWN,
    extra: (
      <>
        <path d="M20 58l24-14v5L20 63z" fill="#3a3048" />
        <path d="M40 74h8v11h-8z" fill="#3a3048" />
      </>
    ),
  },
  emil: {
    skin: '#f1c9a5',
    trousers: '#3b4a63',
    head: (
      <>
        <path d="M20 17l1-10 11-5 11 5 1 10-5-6-14 1z" fill="#d9733a" />
        <path d="M20 18C20-2 44-2 44 18" fill="none" stroke="#26324a" strokeWidth="3" />
        <path d="M16 15h6v11h-6zM42 15h6v11h-6z" fill="#26324a" />
      </>
    ),
    arms: ARMS_DOWN,
    extra: (
      <>
        <path d="M42 62h20v14H42z" fill="#26324a" />
        <path d="M45 66h9M45 70h13" stroke="#7fd8ff" strokeWidth="1.5" />
      </>
    ),
  },
};

const VIEWS = { body: '0 -8 64 126', face: '12 -4 40 40' };

/** One of the four, in the flat facets of the designer's prototype. */
export function Person({ id, skill, crop }: PersonProps): JSX.Element {
  const { skin, trousers, head, extra, arms } = LOOKS[id];

  return (
    <svg
      aria-hidden="true"
      viewBox={VIEWS[crop]}
      className={styles.person}
      data-skill={skill}
      data-crop={crop}
    >
      <path d="M21 78h10v34H20zM33 78h10l1 34H33z" fill={trousers} />
      <path d="M33 78h10l1 34H33z" className={styles.shade} />
      <path d="M18 110h13v6H16zM33 110h13l2 6H33z" fill="#1a1a2a" />
      <path d="M18 42l14-5 14 5-2 40H20z" className={styles.outfit} />
      <path d="M32 37l14 5-2 40H32z" className={styles.shade} />
      <path d="M28 28h8v9l-4 4-4-4z" fill={skin} />
      <path d="M28 28h8v9l-4 4-4-4z" className={styles.shade} />
      {extra}
      {arms}
      <path d="M32 5l11 7v13l-6 7H27l-6-7V12z" fill={skin} />
      <path d="M32 5l11 7v13l-6 7h-5z" className={styles.shade} />
      <path d="M26 19h3v4h-3zM35 19h3v4h-3z" fill="#1a1a2a" />
      {head}
    </svg>
  );
}
