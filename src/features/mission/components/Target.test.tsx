import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { MissionDef } from '../rules/types';
import { MissionScreen } from './MissionScreen';

const rated: MissionDef = { ...FIRST_CONTACT, target: 7 };
const button = (name: string) => screen.getByRole('button', { name });

afterEach(() => {
  localStorage.clear();
});

/** One move from a win: Sol, who needs Slip, on the given turn. */
function show(turn: number, mission: MissionDef = rated) {
  let game = { ...createGame(mission), turn };
  game = withCharacter(game, 'ada', { stepsCleared: 3 });
  game = withCharacter(game, 'ren', { stepsCleared: 4 });
  game = withCharacter(game, 'nils', { stepsCleared: 3 });
  game = withCharacter(game, 'sol', { stepsCleared: 3 });
  render(<MissionScreen initialSession={{ game, undoStack: [] }} />);
  return userEvent.setup();
}

describe('the turn target', () => {
  it('stands beside the turn', () => {
    show(4);
    expect(screen.getByText(/^Turn 4/)).toHaveTextContent('Turn 4 · target 7');
  });

  it('is left out of a mission without one', () => {
    show(4, FIRST_CONTACT);
    expect(screen.queryByText(/target/)).not.toBeInTheDocument();
  });
});

describe('the stars for a win', () => {
  it.each([
    [7, '3 of 3 stars', '7 turns, target 7', 'You met the target.'],
    [6, '3 of 3 stars', '6 turns, target 7', 'You beat the target.'],
    [8, '2 of 3 stars', '8 turns, target 7', 'Finish 1 turn sooner for three stars.'],
    [9, '2 of 3 stars', '9 turns, target 7', 'Finish 2 turns sooner for three stars.'],
    [12, '1 of 3 stars', '12 turns, target 7', 'Finish 3 turns sooner for two stars.'],
  ])('on turn %i are %s', async (turn, stars, result, next) => {
    const user = show(turn);
    await user.click(button('Use Hack'));

    expect(screen.getByText(stars)).toBeInTheDocument();
    expect(screen.getByText(result)).toBeVisible();
    expect(screen.getByText(next)).toBeVisible();
    const heading = screen.getByRole('heading', { name: 'Everyone got out' });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAccessibleDescription(new RegExp(`${stars} ${result} ${next}`));
  });

  it('are not given without a target', async () => {
    const user = show(8, FIRST_CONTACT);
    await user.click(button('Use Hack'));

    expect(screen.queryByText(/stars/i)).not.toBeInTheDocument();
    expect(screen.getByText('Turns taken: 8')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Play it again' })).not.toBeInTheDocument();
  });

  it('are added to the total kept in the browser', async () => {
    localStorage.setItem('first-contact.stars', '10');
    const user = show(8);
    await user.click(button('Use Hack'));

    expect(screen.getByText('Total stars: 12 (2 new)')).toBeVisible();
    expect(localStorage.getItem('first-contact.stars')).toBe('12');
  });

  it('are not given for a loss, which may be tried again', async () => {
    let game = { ...createGame(rated), focus: 2 };
    game = withCharacter(game, 'ren', { health: 1 });
    render(<MissionScreen initialSession={{ game, undoStack: [] }} />);
    await userEvent.click(button('End turn'));

    expect(screen.getByRole('heading', { name: 'Ren was captured' })).toBeVisible();
    expect(screen.queryByText(/stars/i)).not.toBeInTheDocument();
    expect(localStorage.getItem('first-contact.stars')).toBeNull();
  });
});

describe('playing it again', () => {
  // Everyone can clear the only step they have, so each win takes as many turns as are ended first.
  const quick: MissionDef = {
    ...rated,
    target: 1,
    focusPerTurn: 4,
    characters: {
      ada: { ...rated.characters.ada, steps: ['treat'], strikeEvery: 9, strikeOffset: 0 },
      ren: { ...rated.characters.ren, steps: ['fight'], strikeEvery: 9, strikeOffset: 0 },
      sol: { ...rated.characters.sol, steps: ['slip'], strikeEvery: 9, strikeOffset: 0 },
      nils: { ...rated.characters.nils, steps: ['hack'], strikeEvery: 9, strikeOffset: 0 },
    },
  };

  it('starts the same mission and adds only the stars it improves by', async () => {
    const user = userEvent.setup();
    render(<MissionScreen initialSession={{ game: createGame(quick), undoStack: [] }} />);
    const winOn = async (turn: number) => {
      for (let ended = 1; ended < turn; ended += 1) {
        await user.click(button('End turn'));
        await user.click(button('End turn anyway'));
      }
      for (const move of ['Use Treat', 'Use Fight', 'Use Slip', 'Use Hack']) {
        await user.click(button(move));
      }
    };

    await winOn(2);
    expect(screen.getByText('Total stars: 2 (2 new)')).toBeVisible();

    await user.click(button('Play it again'));
    expect(screen.getByText(/^Turn 1/)).toHaveTextContent('Turn 1 · target 1');
    expect(button('Use Treat')).toBeVisible();
    await winOn(4);
    expect(screen.getByText('1 of 3 stars')).toBeInTheDocument();
    expect(screen.getByText('Total stars: 2')).toBeVisible();

    await user.click(button('Play it again'));
    await winOn(1);
    expect(screen.getByText('Total stars: 3 (1 new)')).toBeVisible();

    await user.click(button('Play it again'));
    await winOn(1);
    expect(screen.getByText('Total stars: 3')).toBeVisible();
  });
});
