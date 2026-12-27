import type { JSX } from 'react';
import type { CharacterId } from '../rules/types';
import styles from './Backdrop.module.css';

/** Flakes, each a small diamond. */
const SNOW = [
  'M20 30l4 4-4 4-4-4z',
  'M64 110l4 4-4 4-4-4z',
  'M112 62l4 4-4 4-4-4z',
  'M150 20l4 4-4 4-4-4z',
  'M196 130l4 4-4 4-4-4z',
  'M228 78l4 4-4 4-4-4z',
  'M262 40l4 4-4 4-4-4z',
  'M300 100l4 4-4 4-4-4z',
  'M40 150l4 4-4 4-4-4z',
  'M130 140l4 4-4 4-4-4z',
  'M210 12l4 4-4 4-4-4z',
  'M286 156l4 4-4 4-4-4z',
].join('');

const PLACES: Record<CharacterId, JSX.Element> = {
  // A clinic in Lagos, in the afternoon.
  ada: (
    <>
      <path d="M0 0h480v180H0z" fill="#e3ad72" />
      <path d="M0 0h200L90 146H0z" fill="#ebbd86" />
      <path d="M0 146h480v34H0z" fill="#a4683f" />
      <path d="M0 146h170L90 180H0z" fill="#b5764a" />
      <path d="M178 40h40v64h-40z" fill="#f6ead6" />
      <path d="M192 54h12v12h12v12h-12v12h-12V78h-12V66h12z" fill="#7fb4c4" />
      <path d="M380 30h84v116h-84z" fill="#8f5733" />
      <path d="M388 38h68v108h-68z" fill="#f4d9ae" />
      <path d="M290 60h58v46h-58z" fill="#c98f58" />
      <path d="M294 64h50v18h-50zM294 86h50v16h-50z" fill="#e9cda2" />
    </>
  ),
  // A back street in Osaka, at night.
  ren: (
    <>
      <path d="M0 0h480v180H0z" fill="#33265a" />
      <path d="M0 146h480v34H0z" fill="#1d1536" />
      <path d="M150 180l70-34h90l90 34z" fill="#2b2050" />
      <path d="M150 20h70v126h-70zM330 10h150v136H330z" fill="#261b47" />
      <path d="M220 60h110v86H220z" fill="#2c2152" />
      <path d="M160 34h16v44h-16z" fill="#ff7ab8" className={styles.neon} />
      <path d="M190 48h22v10h-22z" fill="#6fd6e8" />
      <path d="M346 26h62v16h-62z" fill="#6fd6e8" className={styles.neon} />
      <path d="M428 34h14v52h-14z" fill="#ff7ab8" />
      <path d="M350 56h14v14h-14zM374 56h14v14h-14zM350 80h14v14h-14z" fill="#f4cf7a" />
      <path d="M240 74h70v6h-70z" fill="#ff7ab8" />
    </>
  ),
  // A vault in Lima.
  sol: (
    <>
      <path d="M0 0h480v180H0z" fill="#48635c" />
      <path d="M0 146h480v34H0z" fill="#2d413c" />
      <path d="M0 0h480l-60 24H60z" fill="#3a524c" />
      <path d="M60 24h360v122H60z" fill="#557269" />
      <path
        d="M150 40h36v26h-36zM150 72h36v26h-36zM150 104h36v26h-36zM192 40h36v26h-36zM192 72h36v26h-36zM192 104h36v26h-36zM234 40h36v26h-36zM234 72h36v26h-36zM234 104h36v26h-36z"
        fill="#6b8a80"
      />
      <path
        d="M165 51h6v4h-6zM165 83h6v4h-6zM207 51h6v4h-6zM249 51h6v4h-6zM249 83h6v4h-6z"
        fill="#d8c98a"
      />
      <path d="M0 0l60 24v122L0 180zM480 0l-60 24v122l60 34z" fill="#3a524c" />
    </>
  ),
  // A tower block in Oslo, in snow.
  nils: (
    <>
      <path d="M0 0h480v180H0z" fill="#8cc8ee" />
      <path d="M100 146l90-110 60 66 60-84 110 128z" fill="#c6dbee" />
      <path d="M190 36l60 66-20 44zM310 18l110 128h-70z" fill="#a5c1dd" />
      <path d="M0 146h480v34H0z" fill="#e6eefa" />
      <path d="M0 146h210l-90 34H0z" fill="#f6faff" />
      <path d="M322 0h158v146H322z" fill="#5a6c8c" />
      <path d="M336 0h10v146h-10zM456 0h10v146h-10z" fill="#495a78" />
      <path d="M150 146l14-40 14 40zM182 146l10-30 10 30z" fill="#4f7a6a" />
      <path d="M157 126l7-20 7 20zM187 131l5-15 5 15z" fill="#f6faff" />
      {/* Drawn twice, one height apart, so that the fall has no seam. */}
      <g className={styles.snow}>
        <path d={SNOW} />
        <path d={SNOW} transform="translate(0 -180)" />
      </g>
    </>
  ),
};

/** Where a character is. It fills its parent and is cropped to fit. */
export function Backdrop({ id }: { id: CharacterId }): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 180"
      preserveAspectRatio="xMidYMax slice"
      className={styles.backdrop}
    >
      {PLACES[id]}
    </svg>
  );
}
