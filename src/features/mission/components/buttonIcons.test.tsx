import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import type { GameState } from '../rules/types';
import { Mission } from './Mission';
import { MissionScreen } from './MissionScreen';

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

/** Every button on the screen that has no picture in it. */
const bare = () =>
  [...document.querySelectorAll('button')]
    .filter((button) => button.querySelector('svg') === null)
    .map((button) => button.textContent);

it('has a picture on every button, from the briefing to the board', async () => {
  render(<Mission />);
  expect(bare()).toEqual([]);

  await press('Start tutorial');
  expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  expect(bare()).toEqual([]);
});

it('has a picture on every button in a question or a preview', async () => {
  render(<MissionScreen />);
  await press('Borrow Hack from Emil');
  expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
  expect(bare()).toEqual([]);

  await press('Cancel');
  await press('End turn');
  expect(screen.getByRole('button', { name: 'Keep playing' })).toBeInTheDocument();
  expect(bare()).toEqual([]);
});

it('has a picture on every button at the end', () => {
  const game: GameState = {
    ...createGame(FIRST_CONTACT),
    outcome: { status: 'lost', reason: 'trace' },
  };
  render(<MissionScreen initialSession={{ game, undoStack: [] }} />);
  expect(screen.getByRole('button', { name: 'New mission' })).toBeInTheDocument();
  expect(bare()).toEqual([]);
});
