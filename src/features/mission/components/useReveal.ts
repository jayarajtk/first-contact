import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';

type Reveal = {
  open: boolean;
  /** Opens it for a reason other than pointing or focus, such as a blocked press. */
  show: () => void;
  handlers: {
    onPointerEnter: (event: PointerEvent) => void;
    onPointerLeave: () => void;
    onFocus: (event: FocusEvent) => void;
    onBlur: (event: FocusEvent) => void;
  };
};

/**
 * Extra wording that shows while an element is pointed at or has keyboard focus. Escape hides it,
 * and is then marked as handled so that a panel behind it stays open.
 */
export function useReveal(hasWording = true): Reveal {
  const elementRef = useRef<Element>(null);
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = hasWording && (pointed || focused);

  useEffect(() => {
    if (!open) return undefined;
    const hideOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Under a panel there is no wording in use, so the panel is what Escape is for.
      if (elementRef.current?.closest('[inert]')) return;
      event.preventDefault();
      setPointed(false);
      setFocused(false);
    };
    // A finger cannot point away again, so a press anywhere else does it.
    const hideOnPressElsewhere = ({ target }: Event) => {
      if (target instanceof Node && elementRef.current?.contains(target)) return;
      setPointed(false);
    };
    document.addEventListener('pointerdown', hideOnPressElsewhere);
    document.addEventListener('keydown', hideOnEscape, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', hideOnPressElsewhere);
      document.removeEventListener('keydown', hideOnEscape, { capture: true });
    };
  }, [open]);

  return {
    open,
    show: () => {
      setPointed(true);
    },
    handlers: {
      onPointerEnter: ({ currentTarget, pointerType }) => {
        elementRef.current = currentTarget;
        // A finger only passes through on its way to a press.
        if (pointerType !== 'touch') setPointed(true);
      },
      onPointerLeave: () => {
        setPointed(false);
      },
      onFocus: ({ currentTarget, target }) => {
        elementRef.current = currentTarget;
        if (target.matches(':focus-visible')) setFocused(true);
      },
      onBlur: ({ currentTarget, relatedTarget }) => {
        // Focus moving between two parts of the same element has not left it.
        if (relatedTarget instanceof Node && currentTarget.contains(relatedTarget)) return;
        setPointed(false);
        setFocused(false);
      },
    },
  };
}
