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

  expect(show('Ren')).toHaveAttribute('aria-pressed', 'true');
  expect(show('Ada')).toHaveAttribute('aria-pressed', 'false');
  expect(covers()).toHaveLength(1);
  expect(within(scene('Ren, Osaka')).getByRole('button', { name: 'Use Fight' })).toBeVisible();
});

it('shows the moves of the scene that is tapped', async () => {
  render(<MissionScreen />);

  await userEvent.click(show('Sol'));

  const sol = within(scene('Sol, Lima'));
  expect(sol.getByRole('button', { name: 'Borrow Hack from Nils' })).toHaveTextContent(
    'Borrow Hack',
  );
  expect(covers()).toHaveLength(1);
  expect(show('Sol')).toHaveFocus();
});

it('outlines both people in a borrow, and closes the question on tapping another scene', async () => {
  render(<MissionScreen />);
  await userEvent.click(show('Sol'));
  await userEvent.click(screen.getByRole('button', { name: 'Borrow Hack from Nils' }));

  const outlined = [...document.querySelectorAll('section[data-in-borrow="true"]')];
  expect(outlined).toEqual([scene('Sol, Lima'), scene('Nils, Oslo')]);

  await userEvent.click(show('Ada'));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(show('Ada')).toHaveAttribute('aria-pressed', 'true');
});

it('moves on to whoever is in danger when the turn ends', async () => {
  render(<MissionScreen />);
  await userEvent.click(screen.getByRole('button', { name: 'Use Fight' }));
  await userEvent.click(screen.getByRole('button', { name: 'End turn' }));

  expect(show('Ada')).toHaveAttribute('aria-pressed', 'true');
});

it('grows only the scene that was struck hardest, and not again after a move or an undo', async () => {
  const start = createGame(FIRST_CONTACT);
  // Ren is due a strike, and the hunter is about to join in on Sol, who lent and so is hurt more.
  const game = {
    ...start,
    trace: 60,
    mostRecentLender: 'sol' as const,
    characters: {
      ...start.characters,
      sol: { ...start.characters.sol, activity: 'lent' as const },
    },
  };
  render(<MissionScreen initialSession={{ game, undoStack: [] }} />);
  const grown = () => [...document.querySelectorAll('[data-spotlight="true"]')];
  expect(grown()).toHaveLength(0);

  await userEvent.click(show('Nils'));
  await userEvent.click(screen.getByRole('button', { name: 'Take cover' }));
  await userEvent.click(screen.getByRole('button', { name: 'End turn' }));

  expect(grown()).toHaveLength(1);
  expect(scene('Sol, Lima')).toContainElement(grown()[0] as HTMLElement);

  await userEvent.click(show('Ren'));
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
  // Ren is in the most danger, so Ren's moves are already there.
  expect(card).toHaveTextContent('Press Use Fight for Ren.');
  await press(screen.getByRole('button', { name: 'Use Fight' }));
  await next();

  expect(card).toHaveTextContent("Tap Sol's scene.");
  expect(scene('Sol, Lima')).toHaveAttribute('data-pointed', 'true');
  await press(show('Ada'));
  expect(show('Ada')).toHaveAttribute('aria-pressed', 'false');

  await press(show('Sol'));

  expect(card).toHaveTextContent('Press Borrow Hack for Sol.');
  expect(screen.getByRole('status')).toHaveTextContent('Press Borrow Hack for Sol.');
  expect(scene('Sol, Lima')).toHaveAttribute('data-pointed', 'false');
});

it('shows the second hint on turn 2, and the news once that is dismissed', async () => {
  render(<MissionScreen />);
  await userEvent.click(screen.getByRole('button', { name: 'Use Fight' }));
  await userEvent.click(screen.getByRole('button', { name: 'End turn' }));
  const strip = screen.getByRole('group', { name: 'Guidance' });
  expect(strip).toHaveTextContent(/^Lenders take double damage/);

  await userEvent.click(screen.getByRole('button', { name: 'Dismiss hint' }));

  expect(strip).toHaveTextContent('Turn 2. Ren took 1 damage.');
});
