import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { LOCKED, TUTORIAL } from '../content/tutorial';
import { FIRST_CONTACT } from '../rules/firstContact';
import { Mission } from './Mission';

let user: UserEvent;

const button = (name: string) => screen.getByRole('button', { name });
const scene = (name: string) => within(screen.getByRole('region', { name }));
const coach = () => screen.getByRole('group', { name: 'Tutorial' });
/** The buttons that would do something, leaving out the ways out of the tutorial and to help. */
const openButtons = () =>
  screen
    .getAllByRole('button')
    .filter((each) => each.getAttribute('aria-disabled') !== 'true')
    .map((each) => each.getAttribute('aria-label') ?? each.textContent)
    .filter((name) => !['Skip tutorial', 'How to play'].includes(name));

beforeEach(async () => {
  user = userEvent.setup();
  render(<Mission />);
  await user.click(button('Start tutorial'));
});

/** Presses the one open button, whatever it is, and says which it was. */
async function follow(): Promise<string> {
  const open = openButtons();
  // A preview covers the Borrow button, which jsdom does not know, and can be cancelled.
  const [name = '', ...others] = open.includes('Confirm') ? ['Confirm'] : open;
  expect(others).toEqual([]);
  // Every scene has a Take cover, so the open one has to be picked out.
  const target = screen
    .getAllByRole('button', { name })
    .find((each) => each.getAttribute('aria-disabled') !== 'true');
  if (target === undefined) throw new Error(`${name} is not open.`);
  await user.click(target);
  return name;
}

describe('the tutorial', () => {
  it('starts with focus on the first instruction', () => {
    expect(coach()).toHaveFocus();
    expect(coach()).toHaveTextContent(`Tutorial 1 of ${String(TUTORIAL.length)}`);
    expect(screen.getByText('Turn 1')).toBeVisible();
  });

  it('leads through three turns with one button open at a time', async () => {
    const pressed: string[] = [];
    // Two presses a step at most, so a tutorial that is stuck fails rather than hangs.
    for (let presses = 0; presses < TUTORIAL.length * 2; presses += 1) {
      if (openButtons().includes('Finish tutorial')) break;
      pressed.push(await follow());
    }

    expect(pressed.filter((name) => name !== 'Next')).toEqual([
      'Use Fight',
      'Borrow Hack from Nils',
      'Confirm',
      'Take cover',
      'End turn',
      'Borrow Fight from Ren',
      'Confirm',
      'Use Slip',
      'Use Hack',
      'End turn',
      'Use Treat',
      'Borrow Slip from Sol',
      'Confirm',
      'Take cover',
      'End turn',
    ]);
    expect(screen.getByText('Turn 4')).toBeVisible();
    expect(screen.getByText('Sync: ready')).toBeVisible();

    await user.click(button('Finish tutorial'));

    expect(screen.queryByRole('group', { name: 'Tutorial' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ada, Lagos' })).toHaveFocus();
    expect(button('Sync')).toHaveAttribute('aria-disabled', 'false');
    expect(button('Go quiet')).toHaveAttribute('aria-disabled', 'false');
  });

  it('explains why a locked button does nothing', async () => {
    await user.click(button('End turn'));

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(LOCKED);
    expect(button('End turn')).toHaveAccessibleDescription(/Not part of this tutorial step\.$/);
    // Every locked button carries the reason, hidden until it is asked for.
    const shown = screen
      .getAllByText(LOCKED)
      .filter((each) => each.closest('.visually-hidden') === null && !each.closest('[role]'));
    expect(shown).toHaveLength(1);
  });

  it('reads out the next instruction with the result of a move', async () => {
    await user.click(button('Next'));
    expect(coach()).toHaveFocus();

    await user.click(button('Use Fight'));

    const next = TUTORIAL[2]?.text(FIRST_CONTACT, false) ?? '';
    expect(screen.getByRole('status')).toHaveTextContent(`Ren used Fight. Next is Slip. ${next}`);
    expect(within(coach()).getByText(next)).toBeVisible();
  });

  it('asks again for a borrow that was cancelled', async () => {
    await user.click(button('Next'));
    await user.click(button('Use Fight'));
    const asked = coach().textContent;
    await user.click(button('Borrow Hack from Nils'));
    expect(coach()).toHaveTextContent(/Press Confirm/);

    await user.click(button('Cancel'));

    expect(coach().textContent).toBe(asked);
    expect(openButtons()).toEqual(['Borrow Hack from Nils']);
  });

  it('can be skipped at any point, keeping the game as it is', async () => {
    await user.click(button('Next'));
    await user.click(button('Use Fight'));

    await user.click(button('Skip tutorial'));

    expect(screen.queryByRole('group', { name: 'Tutorial' })).not.toBeInTheDocument();
    expect(screen.getByText('Focus 2 of 3')).toBeVisible();
    expect(button('Undo')).toHaveAttribute('aria-disabled', 'false');
    expect(scene('Ren, Osaka').getByRole('button', { name: 'Take cover' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
    expect(screen.getByRole('heading', { name: 'Ada, Lagos' })).toHaveFocus();
  });
});

describe('How to play', () => {
  it('explains the goal, every button and every label, with the mission numbers', async () => {
    await user.click(button('How to play'));

    const help = within(screen.getByRole('dialog', { name: 'How to play' }));
    for (const term of ['Borrow', 'Take cover', 'Go quiet', 'Sync', 'Undo', 'End turn']) {
      expect(help.getByText(term, { selector: 'dt' })).toBeVisible();
    }
    for (const term of ['Focus', 'Trace', 'Hearts', 'Now', 'Exposed', 'Hunter strike', 'Clear']) {
      expect(help.getByText(term, { selector: 'dt' })).toBeVisible();
    }
    expect(help.getByText(/adds 15% trace/)).toBeVisible();

    await user.click(help.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('leaves the tutorial where it was', async () => {
    const before = coach().textContent;

    await user.click(button('How to play'));
    await user.click(button('Close'));

    expect(coach().textContent).toBe(before);
  });
});
