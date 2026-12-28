import type { JSX } from 'react';
import type { CrisisId } from '../rules/types';
import styles from './Threat.module.css';

type ThreatProps = {
  crisis: CrisisId;
  /** Whether it strikes this turn. */
  near: boolean;
};

/** What a crisis threatens someone with, facing left towards them. */
export function Threat({ crisis, near }: ThreatProps): JSX.Element {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 124" className={styles.threat} data-near={near}>
      {drawThreat(crisis, near)}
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

function drawThreat(crisis: CrisisId, near: boolean): JSX.Element {
  switch (crisis) {
    case 'clinic':
      return (
        <>
          <Attacker x={62} weapon={<path d="M-8 50h34v5H8l-2 8H0l2-8h-10z" fill="#0b0d14" />} />
          <Attacker x={14} weapon={<path d="M-8 52h34v5H8l-2 8H0l2-8h-10z" fill="#0b0d14" />} />
        </>
      );
    case 'match':
      return (
        <>
          <Attacker x={72} weapon={<path d="M0 60l-6-34 5-1 6 34z" fill="#c9a06a" />} />
          <Attacker x={42} weapon={<path d="M0 60l-2-22h4l2 22z" fill="#c9d3e0" />} />
          <Attacker x={10} weapon={<path d="M0 60l-8-34 5-1 8 34z" fill="#c9a06a" />} />
        </>
      );
    case 'vault':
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
    case 'building':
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
    case 'ferry':
      return (
        <>
          <Attacker x={68} weapon={<Torch />} />
          <Attacker x={26} weapon={<Torch />} />
        </>
      );
    case 'lift':
      return (
        <>
          {/* The lift drops behind its doors as the strike comes. */}
          <path d="M6 14h108v104H6z" fill="#46565a" />
          <path d="M18 28h84v90H18z" fill="#0b0f16" />
          <path d={near ? 'M18 96h84v22H18z' : 'M18 62h84v56H18z'} fill="#9fb4b7" />
          <path d={near ? 'M58 96h4v22h-4z' : 'M58 62h4v56h-4z'} fill="#46565a" />
          <path
            d={near ? 'M52 28v18l-5 8M66 28v14l6 9' : 'M52 28v34M66 28v14l6 9'}
            stroke="#d9e2e4"
            strokeWidth="3"
            fill="none"
          />
          <path d="M38 0h44v14H38z" fill="#0b0f16" />
          <path d="M50 3h20L60 12z" fill="#ff6b6b" className={styles.pulse} />
        </>
      );
    case 'rooftops':
      return (
        <g className={styles.hover}>
          <path d={near ? 'M52 50L0 124h74z' : 'M54 50L26 124h42z'} fill="#ff6b6b" opacity="0.45" />
          <path d="M14 16h36v4H14zM74 16h36v4H74z" fill="#c9d3e0" />
          <path d="M30 18h4v14h-4zM90 18h4v14h-4zM28 30h68v6H28z" fill="#12141d" />
          <path d="M40 28h44l8 12-14 14H46L32 40z" fill="#3d4358" />
          <path d="M62 28h22l8 12-14 14H62z" fill="#2c3143" />
          <circle cx="52" cy="44" r="7" fill="#ff6b6b" />
        </g>
      );
    case 'gym':
      return (
        <g className={styles.lick}>
          <path
            d={
              near
                ? 'M2 118Q-4 70 24 40q2 18 12 22Q38 22 66 0q0 32 18 46 6-10 6-20 34 40 24 92z'
                : 'M18 118Q10 84 32 62q2 12 10 16 4-28 24-42 0 24 14 34 6-6 6-14 24 30 16 62z'
            }
            fill="#e0483f"
          />
          <path
            d={
              near
                ? 'M18 118q-4-34 18-50 4 14 12 16 4-24 20-38 4 30 18 38 4-4 6-12 12 26 4 46z'
                : 'M30 118q-4-22 12-34 4 8 10 10 2-16 14-26 2 20 14 28 10 10 4 22z'
            }
            fill="#ff9d4d"
          />
          <path d="M44 118q-6-18 10-32 4 10 10 12 10 8 6 20z" fill="#ffe08a" />
        </g>
      );
    case 'tunnel':
      return (
        <>
          <path d="M50 14h70v34H50z" fill="#7f8d95" />
          <path d="M50 31h70v17H50z" fill="#64727b" />
          <path d="M40 8h14v46H40z" fill="#4c5961" />
          <path
            d={near ? 'M44 14Q-4 22 0 116h50Q46 60 50 50z' : 'M44 26Q20 32 20 116h20Q40 62 48 44z'}
            fill="#8fd3e6"
          />
          <path
            d={near ? 'M38 24Q12 48 14 116h12Q24 56 42 38z' : 'M40 34Q28 60 28 116h5Q32 66 44 42z'}
            fill="#d6f1f8"
            className={styles.pulse}
          />
          <circle cx="92" cy="31" r="14" fill="none" stroke="#ff6b6b" strokeWidth="5" />
          <path d="M92 17v28M78 31h28" stroke="#ff6b6b" strokeWidth="4" />
        </>
      );
    case 'train':
      return (
        <>
          {/* The driver's speed dial, whose needle climbs into the red. */}
          <path d="M8 70h104v48H8z" fill="#3a4048" />
          <path d="M60 70h52v48H60z" fill="#2c3138" />
          <circle cx="60" cy="50" r="46" fill="#12141d" />
          <circle cx="60" cy="50" r="39" fill="#eef4ff" />
          <path d="M32 70a34 34 0 0 1 28-54" stroke="#4c5961" strokeWidth="5" fill="none" />
          <path d="M60 16a34 34 0 0 1 28 54" stroke="#ff6b6b" strokeWidth="9" fill="none" />
          <path
            className={styles.speed}
            d={near ? 'M60 50l26 10' : 'M60 50l8-28'}
            stroke="#1a1a2a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="60" cy="50" r="6" fill="#1a1a2a" />
          <path d="M28 102h26v8H28zM66 102h26v8H66z" fill="#ff6b6b" className={styles.pulse} />
        </>
      );
    case 'cableCar':
      return (
        <>
          <path d="M0 14h120v5H0z" fill="#1d2a3d" />
          <circle cx="60" cy="24" r="22" fill="#7f8d95" />
          <path d="M60 2a22 22 0 0 1 0 44z" fill="#64727b" />
          <circle cx="60" cy="24" r="8" fill="#26324a" />
          {/* One strand after another gives way. */}
          <g className={styles.hover} stroke="#ff6b6b" strokeWidth="6" fill="none">
            <path d={near ? 'M48 46l-4 14-16 8' : 'M50 46l-3 30 5 40'} />
            <path d="M60 46l-2 18 5 16-4 14 3 22" />
            <path d={near ? 'M72 46l3 10 15 14' : 'M70 46l4 16 16 6'} />
          </g>
          <path d="M44 108h32v16H44z" fill="#1d2a3d" />
        </>
      );
    case 'serverRoom':
      return (
        <>
          {/* A camera that turns to look. */}
          <path d="M92 0h12v14H92z" fill="#c9d3e0" />
          <path
            d={near ? 'M82 16L-6 96l40 24z' : 'M82 16L34 92l34 26z'}
            fill="#ff6b6b"
            opacity="0.4"
          />
          <path d="M78 6h34v18H78z" fill="#dfe6ee" />
          <path d="M72 9h8v12h-8z" fill="#ff6b6b" />
          <Attacker x={12} weapon={<Baton />} />
        </>
      );
  }
}

function Torch(): JSX.Element {
  return (
    <>
      <path d="M-10 50l-34-16v44z" fill="#ffe9a8" opacity="0.8" />
      <path d="M-10 51h16v7h-16z" fill="#0b0d14" />
    </>
  );
}

function Baton(): JSX.Element {
  return <path d="M-2 58l-10-28 5-2 11 28z" fill="#0b0d14" />;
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
