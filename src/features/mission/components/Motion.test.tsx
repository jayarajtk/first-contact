import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { MissionScreen } from './MissionScreen';

const motion = () => screen.getByRole('switch', { name: 'Motion' });
const moving = () => screen.getByRole('main').getAttribute('data-motion');

/** Sets what the player's system asks for, and returns a way to change it. */
function systemAsks(forLess: boolean) {
  const query = Object.assign(new EventTarget(), { matches: forLess });
  vi.stubGlobal('matchMedia', () => query);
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
