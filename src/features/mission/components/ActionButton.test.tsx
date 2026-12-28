import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionButton } from './ActionButton';

const FULL = 'Borrow Fight from Kai';
const REASON = 'Kai has already lent this turn.';

function setup(reason: string | null = null) {
  const onActivate = vi.fn();
  const onBlocked = vi.fn();
  render(
    <>
      <ActionButton
        label={FULL}
        word="Fight"
        effect="Trace +15%"
        reason={reason}
        onActivate={onActivate}
        onBlocked={onBlocked}
      />
      <button type="button">Elsewhere</button>
    </>,
  );
  const button = screen.getByRole('button', { name: FULL });
  // Closed wording stays on the page for screen readers, so its class says whether it shows.
  const shown = () => !screen.getByText('Trace +15%').closest('div')?.matches('.visually-hidden');
  return { user: userEvent.setup(), button, shown, onActivate, onBlocked };
}

describe('ActionButton wording', () => {
  it('shows one word and keeps the full name', () => {
    const { button, shown } = setup(REASON);

    expect(button).toHaveTextContent(/^Fight$/);
    expect(button).toHaveAccessibleDescription(`Trace +15% ${REASON}`);
    expect(shown()).toBe(false);
  });

  it('shows the rest while pointed at', async () => {
    const { user, button, shown } = setup();

    await user.hover(button);
    expect(shown()).toBe(true);
    expect(screen.getByText(FULL)).toBeVisible();

    await user.unhover(button);
    expect(shown()).toBe(false);
  });

  it('shows the rest on keyboard focus, until Escape or leaving', async () => {
    const { user, button, shown } = setup();

    await user.tab();
    expect(button).toHaveFocus();
    expect(shown()).toBe(true);
    await user.keyboard('{Escape}');
    expect(shown()).toBe(false);

    await user.tab();
    await user.tab({ shift: true });
    expect(shown()).toBe(true);
    await user.tab();
    expect(shown()).toBe(false);
  });

  it('shows why a blocked press did nothing', async () => {
    const { user, button, shown, onActivate, onBlocked } = setup(REASON);

    await user.click(button);

    expect(onActivate).not.toHaveBeenCalled();
    expect(onBlocked).toHaveBeenCalledWith(REASON);
    expect(shown()).toBe(true);
  });
});
