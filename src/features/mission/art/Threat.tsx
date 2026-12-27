import type { JSX } from 'react';
import type { CharacterId } from '../rules/types';
import styles from './Threat.module.css';

type ThreatProps = {
  id: CharacterId;
  /** Whether it strikes this turn. */
  near: boolean;
};

/** A character's crisis, facing left towards them. */
export function Threat({ id, near }: ThreatProps): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 124" className={styles.threat} data-near={near}>
      {drawThreat(id, near)}
    </svg>
  );
}

/** Whoever Meridian sent. */
export function Hunter(): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 60 140" className={styles.hunter} data-drawing="hunter">
      <path d="M30 34l20 8 6 92H4l6-92z" fill="#05070c" />
      <path d="M30 34l20 8 6 92H30z" fill="#1b2130" />
      <path d="M30 4l13 8v16l-8 8H25l-8-8V12z" fill="#05070c" />
      <path d="M30 4l13 8v16l-8 8h-5z" fill="#1b2130" />
      <path d="M17 17h26v5H17z" fill="#ffffff" />
      <path d="M10 42L0 82l6 3 8-22z" fill="#05070c" />
    </svg>
  );
}

function drawThreat(id: CharacterId, near: boolean): JSX.Element {
  switch (id) {
    case 'ada':
      return (
        <>
          <Attacker x={62} weapon={<path d="M-8 50h34v5H8l-2 8H0l2-8h-10z" fill="#0b0d14" />} />
          <Attacker x={14} weapon={<path d="M-8 52h34v5H8l-2 8H0l2-8h-10z" fill="#0b0d14" />} />
        </>
      );
    case 'ren':
      return (
        <>
          <Attacker x={72} weapon={<path d="M0 60l-6-34 5-1 6 34z" fill="#c9a06a" />} />
          <Attacker x={42} weapon={<path d="M0 60l-2-22h4l2 22z" fill="#c9d3e0" />} />
          <Attacker x={10} weapon={<path d="M0 60l-8-34 5-1 8 34z" fill="#c9a06a" />} />
        </>
      );
    case 'sol':
      return (
        <>
          <path d="M34 6h52l28 28v52l-28 28H34L6 86V34z" fill="#7f8d95" />
          <path d="M60 6h26l28 28v52l-28 28H60z" fill="#64727b" />
          <path d="M42 24h36l18 18v36L78 96H42L24 78V42z" fill="#4c5961" />
          <path
            d="M60 38v44M38 60h44M44 44l32 32M76 44L44 76"
            stroke="#aab6bd"
            strokeWidth="4"
            fill="none"
          />
          {/* The air gauge, whose needle drops into the red. */}
          <circle cx="24" cy="100" r="20" fill="#eef4ff" />
          <path d="M10 104a14 14 0 0 1 4-14" stroke="#ff6b6b" strokeWidth="5" fill="none" />
          <path d="M24 86a14 14 0 0 1 14 14" stroke="#4c5961" strokeWidth="3" fill="none" />
          <path
            className={styles.needle}
            d={near ? 'M24 102L12 98' : 'M24 102l5-13'}
            stroke="#1a1a2a"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      );
    case 'nils':
      return (
        <>
          <path d="M10 8h100v108H10z" fill="#26324a" />
          <path d="M20 18h80v98H20z" fill="#9cc4e4" />
          <path d="M44 60h32v56H44z" fill="#5a708f" />
          {/* The shutter comes down as the strike does. */}
          <path d={near ? 'M20 18h80v78H20z' : 'M20 18h80v38H20z'} fill="#e0483f" />
          <path
            d={near ? 'M20 30h80M20 44h80M20 58h80M20 72h80M20 86h80' : 'M20 30h80M20 44h80'}
            stroke="#8f211b"
            strokeWidth="3"
          />
          <path d="M104 0h10v14h-10z" fill="#ff6b6b" />
        </>
      );
  }
}

/** A faceless attacker standing at `x`, with a weapon drawn from the shoulder. */
function Attacker({ x, weapon }: { x: number; weapon: JSX.Element }): JSX.Element {
  return (
    <g transform={`translate(${String(x)} 0)`}>
      {/* A style's transform would replace the one above, so the swaying has its own group. */}
      <g className={styles.sway}>
        <path d="M10 76h11v40H9zM23 76h11l1 40H23z" fill="#12141d" />
        <path d="M7 42l15-5 15 5-3 38H10z" fill="#3d4358" />
        <path d="M22 37l15 5-3 38H22z" fill="#2c3143" />
        <path d="M22 6l11 7v13l-6 8H17l-6-8V13z" fill="#2c3143" />
        <path d="M11 17h18v5H11z" fill="#ff6b6b" />
        <path d="M8 43L-4 54l4 6 14-8z" fill="#3d4358" />
        {weapon}
      </g>
    </g>
  );
}
