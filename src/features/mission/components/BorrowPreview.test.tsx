import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { createSession } from '../session/sessionReducer';
import { MissionScreen } from './MissionScreen';

const scene = (name: string) => within(screen.getByRole('region', { name }));
const kai = () => scene('Kai, Taipei');
const luz = () => scene('Luz, Bogotá');
const emil = () => scene('Emil, Bern');
const button = (name: string) => screen.getByRole('button', { name });
const borrowHack = () => luz().getByRole('button', { name: 'Borrow Hack from Emil' });
const preview = () => screen.queryByRole('dialog', { name: 'Luz borrows Hack from Emil' });
const start = () => createGame(FIRST_CONTACT);
const TRACE_WARNING = 'Trace will reach 100%. Go quiet or win before ending the turn.';

function setup(game: GameState = start()): UserEvent {
  render(<MissionScreen initialSession={{ ...createSession(FIRST_CONTACT), game }} />);
  return userEvent.setup();
}

async function open(game?: GameState): Promise<UserEvent> {
  const user = setup(game);
  await user.click(borrowHack());
  return user;
}

describe('BorrowPreview contents', () => {
  it('shows the cost and forecast without changing the game', async () => {
    await open();

    const panel = preview();
    expect(panel).toHaveTextContent('Trace 0% to 15%');
    expect(panel).toHaveTextContent('Emil will be exposed');
    expect(panel).toHaveTextContent('If you then end the turn: Kai takes 1 damage.');
    expect(panel).not.toHaveTextContent('hunter');
    expect(screen.getByText('Trace 0%')).toBeVisible();
    expect(screen.getByText('Focus 3 of 3')).toBeVisible();
    expect(emil().queryByText('Exposed')).not.toBeInTheDocument();
  });

  it('says when nobody would be hurt', async () => {
    await open(withCharacter(start(), 'kai', { covered: true }));

    expect(preview()).toHaveTextContent('If you then end the turn: nobody is hurt.');
  });

  it('names everyone who would be hurt, including an exposed lender', async () => {
    await open({ ...start(), turn: 4 });

    expect(preview()).toHaveTextContent(
      'If you then end the turn: Awa takes 1 damage and Emil takes 2 damage.',
    );
  });

  it('warns that the hunter will go to the lender’s city', async () => {
    await open({ ...start(), trace: 45 });

    expect(preview()).toHaveTextContent('The hunter will go to Bern.');
    expect(preview()).toHaveTextContent('Emil takes 2 damage');
  });

  it('says the hunter stays when already in the lender’s city', async () => {
    await open({ ...start(), trace: 60, hunterCity: 'emil' });

    expect(preview()).toHaveTextContent('The hunter will stay in Bern.');
  });

  it.each([2, 1])(
    'says when ending the turn would capture a lender on %i health',
    async (health) => {
      let game = withCharacter(start(), 'luz', { stepsCleared: 2 });
      game = withCharacter(game, 'kai', { health });
      const user = setup(game);

      await user.click(luz().getByRole('button', { name: 'Borrow Fight from Kai' }));

      expect(screen.getByRole('dialog')).toHaveTextContent(
        `If you then end the turn: Kai takes ${String(health)} damage and is captured.`,
      );
    },
  );

  it('says when the hunter would leave', async () => {
    await open({ ...start(), trace: 20, hunterCity: 'awa' });

    expect(preview()).toHaveTextContent('The hunter will leave Dakar.');
  });

  it('warns that the trace will reach the limit instead of forecasting damage', async () => {
    await open({ ...start(), trace: 85 });

    expect(preview()).toHaveTextContent(TRACE_WARNING);
    expect(preview()).not.toHaveTextContent('If you then end the turn');
    expect(preview()).not.toHaveTextContent('The hunter');
  });

  it('does not suggest going quiet when the borrow leaves too little Focus for it', async () => {
    await open({ ...start(), trace: 90, focus: 1 });

    expect(preview()).toHaveTextContent(
      'Trace will reach 100%. Ending the turn after this loses the mission.',
    );
    expect(preview()).not.toHaveTextContent('Go quiet');
  });

  it('says a winning borrow gets everyone out, with no warnings', async () => {
    let game: GameState = { ...start(), trace: 90 };
    game = withCharacter(game, 'awa', { stepsCleared: 3 });
    game = withCharacter(game, 'kai', { stepsCleared: 4 });
    game = withCharacter(game, 'emil', { stepsCleared: 4 });
    game = withCharacter(game, 'luz', { stepsCleared: 2 });
    const user = setup(game);
    await user.click(luz().getByRole('button', { name: 'Borrow Fight from Kai' }));

    const panel = screen.getByRole('dialog', { name: 'Luz borrows Fight from Kai' });
    expect(panel).toHaveTextContent('This gets everyone out.');
    expect(panel).not.toHaveTextContent(/Trace|hunter|damage|exposed/);
  });

  it('describes the dialog with the consequences', async () => {
    await open();

    expect(preview()).toHaveAccessibleDescription(/Trace 0% to 15%.*Kai takes 1 damage/);
  });
});

describe('BorrowPreview controls', () => {
  it('takes focus without focusing Confirm, so a second Enter does nothing', async () => {
    const user = setup();
    borrowHack().focus();

    await user.keyboard('{Enter}{Enter}');

    expect(preview()).toHaveFocus();
    expect(screen.getByText('Trace 0%')).toBeVisible();
  });

  it('does not borrow on a double click', async () => {
    const user = setup();

    await user.dblClick(borrowHack());

    expect(preview()).toBeInTheDocument();
    expect(screen.getByText('Trace 0%')).toBeVisible();
  });

  it('applies the borrow on Confirm and moves focus to the heading', async () => {
    const user = await open();

    await user.click(button('Confirm'));

    expect(preview()).not.toBeInTheDocument();
    expect(screen.getByText('Trace 15%')).toBeVisible();
    expect(emil().getByText('Exposed')).toBeVisible();
    expect(luz().getByRole('heading', { name: 'Luz, Bogotá' })).toHaveFocus();
  });

  it.each([
    [
      'Cancel',
      async (user: UserEvent) => {
        await user.click(button('Cancel'));
      },
    ],
    [
      'Escape',
      async (user: UserEvent) => {
        await user.keyboard('{Escape}');
      },
    ],
  ])('closes on %s without borrowing and returns focus to Borrow', async (_, close) => {
    const user = await open();

    await close(user);

    expect(preview()).not.toBeInTheDocument();
    expect(screen.getByText('Trace 0%')).toBeVisible();
    expect(borrowHack()).toHaveFocus();
  });

  it.each<[string, (user: UserEvent) => Promise<void>]>([
    ['another action', (user) => user.click(kai().getByRole('button', { name: 'Use Fight' }))],
    ['asking to end the turn', (user) => user.click(button('End turn'))],
  ])('closes on %s', async (_, act) => {
    const user = await open();

    await act(user);

    expect(preview()).not.toBeInTheDocument();
  });

  it('closes on undo and on end of turn', async () => {
    const user = setup();
    await user.click(kai().getByRole('button', { name: 'Use Fight' }));
    await user.click(borrowHack());

    await user.click(button('Undo'));
    expect(preview()).not.toBeInTheDocument();

    await user.click(kai().getByRole('button', { name: 'Use Fight' }));
    await user.click(borrowHack());
    await user.click(button('End turn'));
    expect(screen.getByText('Turn 2')).toBeVisible();
    expect(preview()).not.toBeInTheDocument();
  });

  it('shows one preview at a time and replaces the end-turn question', async () => {
    const user = setup();
    await user.click(button('End turn'));

    await user.click(borrowHack());
    expect(screen.getAllByRole('dialog')).toHaveLength(1);

    await user.click(scene('Awa, Dakar').getByRole('button', { name: 'Borrow Fight from Kai' }));
    expect(screen.getByRole('dialog', { name: 'Awa borrows Fight from Kai' })).toHaveFocus();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
  });

  it('never opens from an unavailable Borrow button', async () => {
    const user = setup(withCharacter(start(), 'emil', { activity: 'acted' }));

    await user.click(borrowHack());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(borrowHack()).toHaveAccessibleDescription('Emil has already acted this turn.');
  });
});
