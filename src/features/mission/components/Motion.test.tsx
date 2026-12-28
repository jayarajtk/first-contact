import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { MissionScreen } from './MissionScreen';

const motion = () => screen.getByRole('switch', { name: 'Motion' });
const moving = () => screen.getByRole('main').getAttribute('data-motion');

/** Sets what the player's system asks for, and returns a way to change it. */
function systemAsks(forLess: boolean) {
  const query = Object.assign(new EventTarget(), { matches: forLess });
  // Every other question, such as whether this is a phone, gets a no.
  vi.stubGlobal('matchMedia', (media: string) =>
    media.includes('reduced-motion') ? query : Object.assign(new EventTarget(), { matches: false }),
  );
  return (next: boolean) => {
    query.matches = next;
    query.dispatchEvent(new Event('change'));
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('is on until it is switched off', async () => {
  systemAsks(false);
  render(<MissionScreen />);
  expect(motion()).toBeChecked();
  expect(moving()).toBe('true');

  await userEvent.click(motion());

  expect(motion()).not.toBeChecked();
  expect(moving()).toBe('false');
});

it('starts off for someone whose system asks for less motion, who can still switch it on', async () => {
  systemAsks(true);
  render(<MissionScreen />);
  expect(moving()).toBe('false');

  await userEvent.click(motion());
  expect(moving()).toBe('true');
});

it('follows the system until the player has chosen', async () => {
  const change = systemAsks(false);
  render(<MissionScreen />);
  act(() => {
    change(true);
  });
  expect(moving()).toBe('false');

  await userEvent.click(motion());
  act(() => {
    change(false);
    change(true);
  });
  expect(moving()).toBe('true');
});

const press = (name: string, scene = 'main') =>
  userEvent.click(
    within(
      scene === 'main' ? screen.getByRole('main') : screen.getByRole('region', { name: scene }),
    ).getByRole('button', { name }),
  );
const drawn = (selector: string) => document.querySelector(selector);

it('blinks the eye on going quiet, and not on undo', async () => {
  const game = { ...createGame(FIRST_CONTACT), trace: 60, mostRecentLender: 'kai' as const };
  render(<MissionScreen initialSession={{ game, undoStack: [] }} />);

  await press('Go quiet');
  expect(drawn('[data-blink="true"]')).not.toBeNull();

  await press('Undo');
  expect(drawn('[data-blink="true"]')).toBeNull();
  // The hunter is back in Taipei, where they already were.
  expect(drawn('[data-drawing="hunter"]')).not.toBeNull();
  expect(drawn('[data-arriving="true"]')).toBeNull();
});

it('leaves scenes that a move does not touch alone, so their idle motion runs on', async () => {
  render(<MissionScreen />);
  const people = () => [...document.querySelectorAll('section svg[data-crop="body"]')];
  const before = people();

  await press('Use Fight');

  const after = people();
  expect(before.map((person, index) => person === after[index])).toEqual([true, false, true, true]);
});

it('keeps a result but plays nothing again when switched back on', async () => {
  render(<MissionScreen />);
  await press('Use Hack');
  await press('End turn');
  expect(drawn('[data-lunge="true"]')).not.toBeNull();

  await userEvent.click(motion());
  await userEvent.click(motion());

  expect(drawn('[data-effect="hit"]')).toHaveTextContent('-1');
  expect(
    drawn('[data-lunge="true"], [data-hit="true"], [data-fresh="true"], [data-move]'),
  ).toBeNull();
});
