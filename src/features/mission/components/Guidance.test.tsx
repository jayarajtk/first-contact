import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Guidance } from './Guidance';

/** Reports a size as soon as it is asked to watch, as browsers do. jsdom has no layout. */
class ImmediateResizeObserver implements ResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(): void {
    queueMicrotask(() => {
      this.callback([], this);
    });
  }
  unobserve(): void {
    // Nothing to stop: each report is sent once.
  }
  disconnect(): void {
    // Nothing to stop: each report is sent once.
  }
}

/** Gives every element this much content in a box 52 pixels tall. */
function layOut(contentHeight: number): void {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(52);
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(contentHeight);
}

const strip = () => screen.getByRole('group', { name: 'Guidance' });

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ImmediateResizeObserver);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Guidance', () => {
  it('is not a tab stop while everything fits', async () => {
    layOut(52);
    render(<Guidance story="A story." hint={null} onDismissHint={vi.fn()} />);

    await userEvent.tab();

    expect(strip()).not.toHaveFocus();
  });

  it('is a tab stop when its text overflows, so the keyboard can scroll it', async () => {
    layOut(120);
    render(<Guidance story="A story." hint={null} onDismissHint={vi.fn()} />);
    await waitFor(() => {
      expect(strip()).toHaveAttribute('tabindex', '0');
    });

    await userEvent.tab();

    expect(strip()).toHaveFocus();
  });

  it('keeps the focus when its hint is dismissed', async () => {
    layOut(52);
    const onDismissHint = vi.fn();
    render(<Guidance story={null} hint="A hint." onDismissHint={onDismissHint} />);

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss hint' }));

    expect(strip()).toHaveFocus();
    expect(onDismissHint).toHaveBeenCalledOnce();
  });
});
