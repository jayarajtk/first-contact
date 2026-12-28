import type { JSX } from 'react';
import type { CrisisId } from '../rules/types';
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

const PLACES: Record<CrisisId, JSX.Element> = {
  // A clinic in Dakar, in the afternoon.
  clinic: (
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
  // A back street in Taipei, at night.
  match: (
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
  // A vault in Bogotá.
  vault: (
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
  // A tower block in Bern, in snow.
  building: (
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
  // The open deck of a ferry, at night.
  ferry: (
    <>
      <path d="M0 0h480v180H0z" fill="#1c3a5e" />
      <path d="M0 0h230L60 92H0z" fill="#234670" />
      <circle cx="120" cy="34" r="16" fill="#f3ead0" />
      <path d="M0 88h480v60H0z" fill="#122a47" />
      <path
        d="M20 100h46v3H20zM96 112h70v3H96zM200 99h52v3h-52zM280 116h40v3h-40z"
        fill="#4b7196"
      />
      {/* The cabin, with its windows lit. */}
      <path d="M340 22h140v126H340z" fill="#d8dfe6" />
      <path d="M340 22h30v126h-30z" fill="#b9c4cf" />
      <path d="M384 44h28v24h-28zM424 44h28v24h-28z" fill="#f4cf7a" />
      <path d="M384 88h32v60h-32z" fill="#7d8fa3" />
      <path d="M0 146h480v34H0z" fill="#7a5a3e" />
      <path d="M0 154h480v3H0zM0 166h480v3H0z" fill="#64482f" />
      <path
        d="M0 104h340v5H0zM0 124h340v4H0zM30 104h5v42h-5zM110 104h5v42h-5zM190 104h5v42h-5zM290 104h5v42h-5z"
        fill="#e6edf3"
      />
    </>
  ),
  // Inside a hospital lift.
  lift: (
    <>
      <path d="M0 0h480v180H0z" fill="#8fa6a9" />
      <path d="M0 0h480l-90 22H90z" fill="#d6e4e4" />
      <path d="M170 6h140l-14 9H184z" fill="#fff7d6" />
      <path d="M90 22h300v124H90z" fill="#b4c8ca" />
      <path d="M90 22h100L90 128z" fill="#c4d6d7" />
      <path d="M189 22h3v124h-3zM289 22h3v124h-3z" fill="#8fa6a9" />
      <path d="M0 180l90-34h300l90 34z" fill="#5d7276" />
      <path d="M102 92h276v6H102z" fill="#eef5f5" />
      <path d="M104 34h34v44h-34z" fill="#5d7276" />
      <path d="M110 40h22v12h-22z" fill="#ffe08a" />
      <path d="M111 58h7v5h-7zM124 58h7v5h-7zM111 68h7v5h-7zM124 68h7v5h-7z" fill="#d6e4e4" />
    </>
  ),
  // Rooftops in Taipei, at dusk.
  rooftops: (
    <>
      <path d="M0 0h480v180H0z" fill="#5b4a8c" />
      <path d="M0 62h480v84H0z" fill="#8a5f9e" />
      <path d="M0 100h480v46H0z" fill="#c9849c" />
      <path
        d="M0 84h44v62H0zM52 64h38v82H52zM98 92h50v54H98zM156 74h30v72h-30zM290 80h40v66h-40zM338 56h34v90h-34zM380 90h100v56H380z"
        fill="#43356e"
      />
      <path
        d="M60 74h7v7h-7zM74 90h7v7h-7zM164 84h6v6h-6zM346 68h7v7h-7zM356 88h7v7h-7zM300 92h6v6h-6zM16 96h7v7h-7z"
        fill="#f4cf7a"
      />
      {/* A water tank on this roof. */}
      <path d="M106 66l26-16 26 16v44h-52z" fill="#7a6f9c" />
      <path d="M132 50l26 16v44h-26z" fill="#655a86" />
      <path d="M110 110h5v36h-5zM149 110h5v36h-5z" fill="#2c2350" />
      <path d="M0 146h480v34H0z" fill="#2c2350" />
      <path d="M0 140h480v8H0z" fill="#3b3064" />
    </>
  ),
  // A boxing gym, full of smoke.
  gym: (
    <>
      <path d="M0 0h480v180H0z" fill="#4a3b3a" />
      <path d="M0 0h480v34H0z" fill="#362a2b" />
      <path d="M30 44h86v40H30zM366 44h86v40h-86z" fill="#6b5650" />
      <path d="M72 44h3v40h-3zM408 44h3v40h-3zM30 62h86v3H30zM366 62h86v3h-86z" fill="#4a3b3a" />
      <path d="M0 146h480v34H0z" fill="#2b2224" />
      <path d="M96 138h288l34 42H62z" fill="#7f8ea0" />
      <path d="M100 74h7v68h-7zM373 74h7v68h-7z" fill="#d9c9a3" />
      <path d="M100 82h280v4H100zM100 102h280v4H100zM100 122h280v4H100z" fill="#e8e2d6" />
      <path d="M168 0h3v30h-3z" fill="#1d1718" />
      <path d="M156 30h27v56l-6 6h-15l-6-6z" fill="#8a6a45" />
      <path d="M170 30h13v56l-6 6h-7z" fill="#6f5334" />
      <path d="M0 0h480v18q-40 16-80 2t-80 6-80-4-80 8-80-6-80 2z" fill="#1d1718" opacity="0.7" />
    </>
  ),
  // A flooded tunnel under Bogotá.
  tunnel: (
    <>
      <path d="M0 0h480v180H0z" fill="#3b4a52" />
      <path
        d="M0 60h46v4H0zM0 100h40v4H0zM434 60h46v4h-46zM440 100h40v4h-40zM60 20h40v4H60zM380 20h40v4h-40z"
        fill="#55666f"
      />
      <path d="M40 180V80Q240-60 440 80v100z" fill="#24313a" />
      <path d="M110 180v-78Q240 6 370 102v78z" fill="#16202a" />
      <path d="M225 22h30v8h-30z" fill="#f4cf7a" />
      <path d="M0 144q30-8 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0v36H0z" fill="#2f7690" />
      <path d="M0 158q30-6 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0v22H0z" fill="#3f8fa8" />
    </>
  ),
  // The inside of a moving train.
  train: (
    <>
      <path d="M0 0h480v180H0z" fill="#d9cfae" />
      <path d="M0 0h480v18H0z" fill="#b8ad8a" />
      <path d="M40 34h110v62H40zM186 34h110v62H186zM332 34h110v62H332z" fill="#7fb8d6" />
      <path d="M40 78h110v18H40zM186 78h110v18H186zM332 78h110v18H332z" fill="#7fa06a" />
      {/* What goes by, too fast to make out. */}
      <path
        d="M46 48h50v3H46zM82 64h60v3H82zM192 58h62v3h-62zM236 44h52v3h-52zM340 50h44v3h-44zM372 66h62v3h-62z"
        fill="#eaf6fc"
      />
      <path
        d="M34 28h122v6H34zM180 28h122v6H180zM326 28h122v6H326zM34 96h122v6H34zM180 96h122v6H180zM326 96h122v6H326z"
        fill="#8f8464"
      />
      <path d="M0 146h480v34H0z" fill="#5a5f66" />
      <path d="M52 108h84v38H52zM344 108h84v38h-84z" fill="#3f7d78" />
      <path d="M52 108h84v9H52zM344 108h84v9h-84z" fill="#57a09a" />
      <path d="M166 18h5v128h-5zM310 18h5v128h-5z" fill="#f0e9d2" />
    </>
  ),
  // The inside of a cable car, high over the snow.
  cableCar: (
    <>
      <path d="M0 0h480v180H0z" fill="#7fa3cb" />
      <path d="M0 146l90-96 74 66 66-86 120 96 60-46 70 60v40H0z" fill="#b3cae2" />
      <path d="M230 30l120 96-60 20zM90 50l74 66-40 30z" fill="#95b1d0" />
      <g className={styles.snow}>
        <path d={SNOW} />
        <path d={SNOW} transform="translate(0 -180)" />
      </g>
      <path d="M0 0h480v16H0zM0 104h480v42H0z" fill="#2d3a55" />
      <path d="M0 98h480v7H0z" fill="#46587c" />
      <path
        d="M0 16h14v88H0zM150 16h10v88h-10zM318 16h10v88h-10zM466 16h14v88h-14z"
        fill="#2d3a55"
      />
      <path d="M0 146h480v34H0z" fill="#1b2437" />
      <path d="M0 152h480v3H0zM0 164h480v3H0z" fill="#26324a" />
      <path
        d="M200 16h4v16h-4zM196 32h12v10h-12zM276 16h4v16h-4zM272 32h12v10h-12z"
        fill="#c9d3e0"
      />
    </>
  ),
  // A server room in Bern.
  serverRoom: (
    <>
      <path d="M0 0h480v180H0z" fill="#16323f" />
      <path d="M0 0h480l-110 26H110z" fill="#214756" />
      <path d="M190 5h100l-10 8h-80z" fill="#dff6fb" />
      <path d="M0 180l110-34h260l110 34z" fill="#2c5564" />
      <path d="M110 26h260v120H110z" fill="#1c3f4e" />
      <path d="M0 0l40 10v158L0 180zM480 0l-40 10v158l40 12z" fill="#0c1d26" />
      <path
        d="M50 12h56v148l-56 16zM430 12h-56v148l56 16zM120 34h44v110h-44zM316 34h44v110h-44z"
        fill="#0f2530"
      />
      <path
        d="M58 32h40v4H58zM58 56h40v4H58zM58 80h40v4H58zM58 104h40v4H58zM58 128h40v4H58zM382 32h40v4h-40zM382 56h40v4h-40zM382 80h40v4h-40zM382 104h40v4h-40zM382 128h40v4h-40zM126 48h32v3h-32zM126 68h32v3h-32zM126 88h32v3h-32zM126 108h32v3h-32zM322 48h32v3h-32zM322 68h32v3h-32zM322 88h32v3h-32zM322 108h32v3h-32z"
        fill="#2f6274"
      />
      <path
        d="M60 42h5v5h-5zM70 42h5v5h-5zM60 90h5v5h-5zM384 66h5v5h-5zM394 66h5v5h-5zM128 56h4v4h-4zM324 96h4v4h-4zM334 96h4v4h-4z"
        fill="#5fe0b0"
        className={styles.neon}
      />
      <path
        d="M80 66h5v5h-5zM60 114h5v5h-5zM384 90h5v5h-5zM404 114h5v5h-5zM138 76h4v4h-4zM324 76h4v4h-4z"
        fill="#ffe08a"
        className={styles.neon}
      />
    </>
  ),
};

/** Where a crisis happens. It fills its parent and is cropped to fit. */
export function Backdrop({ crisis }: { crisis: CrisisId }): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 480 180"
      preserveAspectRatio="xMidYMax slice"
      className={styles.backdrop}
    >
      {PLACES[crisis]}
    </svg>
  );
}
