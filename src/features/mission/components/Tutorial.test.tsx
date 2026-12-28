import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { TUTORIAL } from '../content/tutorial';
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
    .map((each) => each.getAttribute('aria-label') ?? each.textContent.replace(/[+-]\d+%/, ''))
    .filter((name) => !['Skip tutorial', 'How to play'].includes(name));

beforeEach(async () => {
  user = userEvent.setup();
  render(<Mission />);
  await user.click(button('Start tutorial'));
});

/** By keyboard, as every element here is in the same place, where a second click is ignored. */
async function press(name: string): Promise<void> {
  button(name).focus();
  await user.keyboard('{Enter}');
}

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
  target.focus();
  await user.keyboard('{Enter}');
  return name;
}

describe('the tutorial', () => {
  it('starts with focus on the first card', () => {
    expect(coach()).toHaveFocus();
    expect(coach()).toHaveTextContent(`Turn 1, card 1 of ${String(TUTORIAL.length)}`);
    expect(coach()).toHaveAccessibleDescription(
      /^You play all four people\. Each one is in trouble/,
    );
  });

  it('leads through five turns with one button open and everything it points at on screen', async () => {
    const pressed: string[] = [];
    // Two presses a card at most, so a tutorial that is stuck fails rather than hangs.
    for (let presses = 0; presses < TUTORIAL.length * 2; presses += 1) {
      // Every number on the card has its thing on the board, and the card is what is read next.
      const step = TUTORIAL[Number(/card (\d+)/.exec(coach().textContent)?.[1]) - 1];
      const previewing = screen.queryByRole('dialog') !== null;
      const lesson = previewing && step !== undefined && 'confirm' in step ? step.confirm : step;
      for (const { light } of lesson?.notices ?? []) {
        expect(document.querySelectorAll(`[data-light="${light}"]`), light).toHaveLength(1);
      }
      if (!previewing) expect(coach()).toHaveFocus();
      if (openButtons().includes('Finish tutorial')) break;
      pressed.push(await follow());
    }

    expect(pressed.filter((name) => name !== 'Next')).toEqual([
      'Use Fight',
      'Borrow Hack from Emil',
      'Confirm',
      'Take cover',
      'End turn',
      'Borrow Fight from Kai',
      'Confirm',
      'Use Slip',
      'Use Hack',
      'End turn',
      'Use Treat',
      'Borrow Slip from Luz',
      'Confirm',
      'Take cover',
      'End turn',
      'Sync',
      'End turn',
      'Go quiet',
      'Go quiet',
      'Use Fight',
      'End turn',
    ]);
    expect(screen.getByText('Turn 6')).toBeVisible();

    await press('Finish tutorial');

    expect(screen.queryByRole('group', { name: 'Tutorial' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Awa, Dakar' })).toHaveFocus();
    expect(button('Borrow Treat from Awa')).toHaveAttribute('aria-disabled', 'false');
    expect(button('Go quiet')).toHaveAttribute('aria-disabled', 'false');
  });

  it('keeps every other button out of the way of the keyboard, and says why', async () => {
    expect(button('End turn')).toHaveAccessibleDescription(/Not part of this tutorial step\.$/);
    expect(button('End turn')).toHaveAttribute('tabindex', '-1');
    await press('End turn');
    expect(screen.getByText('Turn 1')).toBeVisible();
    await press('Next');

    await user.tab();
    expect(button('Skip tutorial')).toHaveFocus();
    await user.tab();
    expect(button('Use Fight')).toHaveFocus();
  });

  it('reads out what a move did, then the next card', async () => {
    await press('Next');
    await press('Use Fight');

    expect(screen.getByRole('status')).toHaveTextContent('Kai used Fight. Next is Slip.');
    expect(coach()).toHaveFocus();
    expect(coach()).toHaveAccessibleDescription(/^One symbol cleared\./);
  });

  it('explains the price of a borrow, and asks again if it is cancelled', async () => {
    await press('Next');
    await press('Use Fight');
    await press('Next');
    const asked = coach().textContent;
    await press('Borrow Hack from Emil');
    expect(coach()).toHaveTextContent('Press Confirm');
    expect(screen.getByRole('status')).toHaveTextContent('Trace goes up by 15%.');

    await press('Cancel');

    expect(coach().textContent).toBe(asked);
    expect(openButtons()).toEqual(['Borrow Hack from Emil']);
  });

  it('closes an open borrow preview when it is skipped', async () => {
    await press('Next');
    await press('Use Fight');
    await press('Next');
    await press('Borrow Hack from Emil');

    await press('Skip tutorial');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Awa, Dakar' })).toHaveFocus();
  });

  it('can be skipped at any point, keeping the game as it is', async () => {
    await press('Next');
    await press('Use Fight');

    await press('Skip tutorial');

    expect(screen.queryByRole('group', { name: 'Tutorial' })).not.toBeInTheDocument();
    expect(screen.getByText('Focus 2 of 3')).toBeVisible();
    expect(button('Undo')).toHaveAttribute('aria-disabled', 'false');
    expect(scene('Kai, Taipei').getByRole('button', { name: 'Take cover' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
    expect(screen.getByRole('heading', { name: 'Awa, Dakar' })).toHaveFocus();
  });
});

describe('How to play', () => {
  it('explains the goal, every button and every label, with the mission numbers', async () => {
    await press('Skip tutorial');
    await press('How to play');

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

  it('waits until the last card of the tutorial', async () => {
    const waiting = () => button('How to play').closest('[inert]') !== null;
    expect(waiting()).toBe(true);

    await press('Skip tutorial');

    expect(waiting()).toBe(false);
  });
});
