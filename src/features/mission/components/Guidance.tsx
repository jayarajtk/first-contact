import { useEffect, useRef, type JSX } from 'react';
import styles from './Guidance.module.css';
import { Hint } from './Hint';

type GuidanceProps = {
  /** The sentence about the latest borrow or sync, or `null`. */
  story: string | null;
  /** The hint to show under it, or `null`. */
  hint: string | null;
  onDismissHint: () => void;
};

/**
 * The strip above the scenes. Its height is fixed on wide screens, so enlarged text makes it
 * scroll. Only then is it a tab stop, which lets the keyboard scroll it.
 */
export function Guidance({ story, hint, onDismissHint }: GuidanceProps): JSX.Element {
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (strip === null) return undefined;
    const sizes = new ResizeObserver(() => {
      // Set on the element, since it follows from layout and nothing else needs to render.
      strip.tabIndex = strip.scrollHeight > strip.clientHeight ? 0 : -1;
    });
    // The strip's own size can stay put while its text grows, so the text is watched too.
    const watch = () => {
      sizes.disconnect();
      for (const element of [strip, ...strip.children]) sizes.observe(element);
    };
    const contents = new MutationObserver(watch);
    contents.observe(strip, { childList: true });
    watch();
    return () => {
      contents.disconnect();
      sizes.disconnect();
    };
  }, []);

  return (
    <div
      ref={stripRef}
      role="group"
      aria-label="Guidance"
      // Focusable from the script but not a tab stop, until the effect finds that it overflows.
      tabIndex={-1}
      className={styles.guide}
    >
      {story !== null && <p className={styles.story}>{story}</p>}
      {hint !== null && (
        <Hint
          text={hint}
          onDismiss={() => {
            // The button is about to go, so its strip keeps the focus.
            stripRef.current?.focus();
            onDismissHint();
          }}
        />
      )}
    </div>
  );
}
