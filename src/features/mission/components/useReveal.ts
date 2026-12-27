import { useEffect, useState, type FocusEvent } from 'react';

type Reveal = {
  open: boolean;
  /** Opens it for a reason other than pointing or focus, such as a blocked press. */
  show: () => void;
  handlers: {
    onPointerEnter: () => void;
    onPointerLeave: () => void;
    onFocus: (event: FocusEvent) => void;
    onBlur: (event: FocusEvent) => void;
  };
};

/** Extra wording that shows while an element is pointed at or has keyboard focus. */
export function useReveal(): Reveal {
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = pointed || focused;

  useEffect(() => {
    if (!open) return undefined;
    const hideOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setPointed(false);
      setFocused(false);
    };
    document.addEventListener('keydown', hideOnEscape);
    return () => {
      document.removeEventListener('keydown', hideOnEscape);
    };
  }, [open]);

  return {
    open,
    show: () => {
      setPointed(true);
    },
    handlers: {
      onPointerEnter: () => {
        setPointed(true);
      },
      onPointerLeave: () => {
        setPointed(false);
      },
      onFocus: ({ target }) => {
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
