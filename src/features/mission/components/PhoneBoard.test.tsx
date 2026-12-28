import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FIRST_CONTACT } from '../rules/firstContact';
import { createGame } from '../rules/createGame';
import { MissionScreen } from './MissionScreen';

const scene = (name: string) => screen.getByRole('region', { name });
const show = (name: string) => screen.getByRole('button', { name: `Show ${name}'s moves` });
const covers = () => screen.getAllByRole('button', { name: 'Take cover' });

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) =>
    Object.assign(new EventTarget(), { matches: query.includes('portrait') }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('starts on whoever is in the most danger, with only their moves', () => {
  render(<MissionScreen />);

  expect(show('Kai')).toHaveAttribute('aria-pressed', 'true');
  expect(show('Awa')).toHaveAttribute('aria-pressed', 'false');
  expect(covers()).toHaveLength(1);
  expect(within(scene('Kai, Taipei')).getByRole('button', { name: 'Use Fight' })).toBeVisible();
});

it('shows the moves of the scene that is tapped', async () => {
  render(<MissionScreen />);

  await userEvent.click(show('Luz'));

  const luz = within(scene('Luz, Bogotá'));
  expect(luz.getByRole('button', { name: 'Borrow Hack from Emil' })).toHaveTextContent(
    'Borrow Hack',
  );
  expect(covers()).toHaveLength(1);
  expect(show('Luz')).toHaveFocus();
});

it('outlines both people in a borrow, and closes the question on tapping another scene', async () => {
  render(<MissionScreen />);
  await userEvent.click(show('Luz'));
  await userEvent.click(screen.getByRole('button', { name: 'Borrow Hack from Emil' }));

  const outlined = [...document.querySelectorAll('section[data-in-borrow="true"]')];
  expect(outlined).toEqual([scene('Luz, Bogotá'), scene('Emil, Bern')]);

  await userEvent.click(show('Awa'));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(show('Awa')).toHaveAttribute('aria-pressed', 'true');
});

it('moves on to whoever is in danger when the turn ends', async () => {
  render(<MissionScreen />);
  await userEvent.click(screen.getByRole('button', { name: 'Use Fight' }));
  await userEvent.click(screen.getByRole('button', { name: 'End turn' }));

  expect(show('Awa')).toHaveAttribute('aria-pressed', 'true');
});

it('grows only the scene that was struck hardest, and not again after a move or an undo', async () => {
  const start = createGame(FIRST_CONTACT);
  // Kai is due a strike, and the hunter is about to join in on Luz, who lent and so is hurt more.
  const game = {
    ...start,
    trace: 60,
    mostRecentLender: 'luz' as const,
    characters: {
      ...start.characters,
      luz: { ...start.characters.luz, activity: 'lent' as const },
    },
  };
  render(<MissionScreen initialSession={{ game, undoStack: [] }} />);
  const grown = () => [...document.querySelectorAll('[data-spotlight="true"]')];
  expect(grown()).toHaveLength(0);

  await userEvent.click(show('Emil'));
  await userEvent.click(screen.getByRole('button', { name: 'Take cover' }));
  await userEvent.click(screen.getByRole('button', { name: 'End turn' }));

  expect(grown()).toHaveLength(1);
  expect(scene('Luz, Bogotá')).toContainElement(grown()[0] as HTMLElement);

  await userEvent.click(show('Kai'));
  await userEvent.click(screen.getByRole('button', { name: 'Use Fight' }));
  expect(grown()).toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(grown()).toHaveLength(0);
});

it('keeps the Motion switch inside How to play', async () => {
  render(<MissionScreen />);
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'How to play' }));
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('switch', { name: 'Motion' }));

  expect(screen.getByRole('main')).toHaveAttribute('data-motion', 'false');
});

it('tells the tutorial player to tap a scene, and points at it', async () => {
  render(<MissionScreen tutorial />);
  const card = screen.getByRole('group', { name: 'Tutorial' });
  // By keyboard, as every element here is in the same place, where a second click is ignored.
  const press = async (target: HTMLElement) => {
    target.focus();
    await userEvent.keyboard('{Enter}');
  };
  const next = () => press(screen.getByRole('button', { name: 'Next' }));
  await next();
  // Kai is in the most danger, so Kai's moves are already there.
  expect(card).toHaveTextContent('Press Use Fight for Kai.');
  await press(screen.getByRole('button', { name: 'Use Fight' }));
  await next();

  expect(card).toHaveTextContent("Tap Luz's scene.");
  expect(scene('Luz, Bogotá')).toHaveAttribute('data-pointed', 'true');
  await press(show('Awa'));
  expect(show('Awa')).toHaveAttribute('aria-pressed', 'false');

  await press(show('Luz'));

  expect(card).toHaveTextContent('Press Borrow Hack for Luz.');
  expect(screen.getByRole('status')).toHaveTextContent('Press Borrow Hack for Luz.');
  expect(scene('Luz, Bogotá')).toHaveAttribute('data-pointed', 'false');
});

it('shows the second hint on turn 2, and the news once that is dismissed', async () => {
  render(<MissionScreen />);
  await userEvent.click(screen.getByRole('button', { name: 'Use Fight' }));
  await userEvent.click(screen.getByRole('button', { name: 'End turn' }));
  const strip = screen.getByRole('group', { name: 'Guidance' });
  expect(strip).toHaveTextContent(/^Lenders take double damage/);

  await userEvent.click(screen.getByRole('button', { name: 'Dismiss hint' }));

  expect(strip).toHaveTextContent('Turn 2. Kai took 1 damage.');
});
