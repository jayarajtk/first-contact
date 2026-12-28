import { useEffect, type CSSProperties, type JSX, type RefObject } from 'react';
import { TUTORIAL, type Card } from '../content/tutorial';
import { Coach } from './Coach';
import { darkPath, grow, joinOverlaps, placeCard, type Box } from './litBoxes';
import styles from './Lesson.module.css';
import { useBoxes } from './useBoxes';
import { useSinglePresses } from './useSinglePresses';

type LessonProps = {
  /** Which step this is, from 0. */
  index: number;
  turn: number;
  card: Card;
  /** Whether the step asks for a move, rather than only being read. */
  asks: boolean;
  onNext: () => void;
  onSkip: () => void;
  coachRef: RefObject<HTMLDivElement | null>;
};

/** The button to press, or the scene to tap first. Under a borrow preview, a scene is inert. */
const TARGET = ':is([data-guide="target"], [data-pointed="true"]) button:not([inert] *)';
/** A borrow preview is lit as a whole, as its words and Cancel belong to the question. */
const PREVIEW = '[data-light="preview"]';
/** Room between a thing and its ring. */
const MARGIN = 4;
/** The button, the preview and two things to notice. */
const MOST_HOLES = 4;

/** One tutorial step: the dark, the light on what matters, and the card that explains it. */
export function Lesson(props: LessonProps): JSX.Element {
  const { index, turn, card, asks, onNext, onSkip, coachRef } = props;
  useSinglePresses();
  const lights = card.notices.map(({ light }) => `[data-light="${light}"]`);
  const {
    window,
    card: size,
    boxes,
  } = useBoxes([asks ? TARGET : '', PREVIEW, ...lights], coachRef);
  const [target = null, preview = null, ...notices] = boxes.map((box) => box && grow(box, MARGIN));
  const present = (box: Box | null): box is Box => box !== null;
  const lit = [target, preview, ...notices].filter(present);
  const at = placeCard(size, window, preview ?? target, notices.filter(present));

  const inView = [...lights, asks ? TARGET : PREVIEW].join('|');
  useEffect(() => {
    // On a small window not everything may fit. The button comes last, so that it always does.
    for (const selector of inView.split('|')) {
      document.querySelector(selector)?.scrollIntoView({ block: 'nearest' });
    }
    // A window of another size moves everything, but the player's own scrolling is left alone.
  }, [index, inView, window.width, window.height]);

  return (
    <>
      <div
        aria-hidden="true"
        className={styles.dark}
        style={{ clipPath: darkPath(window, joinOverlaps(lit), MOST_HOLES) }}
      />
      {notices.map(
        (box, order) =>
          box !== null && (
            <div key={order} aria-hidden="true" className={styles.ring} style={placed(box)}>
              <span className={styles.pin} style={pinned(box)}>
                {order + 1}
              </span>
            </div>
          ),
      )}
      {target !== null && (
        <div aria-hidden="true" className={styles.target} style={placed(target)} />
      )}
      <Coach
        ref={coachRef}
        label={`Turn ${String(turn)}, card ${String(index + 1)} of ${String(TUTORIAL.length)}`}
        card={card}
        asks={asks}
        last={index === TUTORIAL.length - 1}
        style={{
          transform: `translate(${String(Math.round(at.x))}px, ${String(Math.round(at.y))}px)`,
        }}
        onNext={onNext}
        onSkip={onSkip}
      />
    </>
  );
}

function placed({ x, y, width, height }: Box): CSSProperties {
  return { transform: `translate(${String(x)}px, ${String(y)}px)`, width, height };
}

/** Beside the corner of a ring, so it never hides the first letter, but always in the window. */
function pinned({ x, y }: Box): CSSProperties {
  return { left: Math.max(-18, 2 - x), top: Math.max(-8, 2 - y) };
}
