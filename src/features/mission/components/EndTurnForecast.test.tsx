import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SYNC_LINE } from '../content/copy';
import { createGame } from '../rules/createGame';
import { endTurn } from '../rules/endTurn';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { createSession } from '../session/sessionReducer';
import { MissionScreen } from './MissionScreen';

const start = createGame(FIRST_CONTACT);
const button = (name: string) => screen.getByRole('button', { name });
const scene = (name: string) => within(screen.getByRole('region', { name }));

function setup(game: GameState = start): UserEvent {
  render(<MissionScreen initialSession={{ ...createSession(FIRST_CONTACT), game }} />);
  return userEvent.setup();
}

/** The line is on screen and describes End turn, so both kinds of player get it. */
function expectForecast(text: string): void {
  expect(screen.getByText(text)).toBeVisible();
  expect(button('End turn')).toHaveAccessibleDescription(text);
}

describe('the forecast beside End turn', () => {
  it('says who would be hurt, and changes with every move', async () => {
    const user = setup();
    expectForecast('If you end the turn now: Kai takes 1 damage.');

    await user.click(scene('Kai, Taipei').getByRole('button', { name: 'Take cover' }));
    expectForecast('If you end the turn now: nobody is hurt.');

    await user.click(button('Undo'));
    expectForecast('If you end the turn now: Kai takes 1 damage.');
  });

  it('stays after a borrow is confirmed', async () => {
    const user = setup({ ...start, trace: 45 });

    await user.click(scene('Luz, Bogotá').getByRole('button', { name: 'Borrow Hack from Emil' }));
    await user.click(button('Confirm'));

    expectForecast(
      'If you end the turn now: Kai takes 1 damage and Emil takes 2 damage. ' +
        'The hunter will go to Bern.',
    );
  });

  it.each<[string, Partial<GameState>]>([
    ['The hunter will stay in Dakar.', { trace: 60, mostRecentLender: 'awa' }],
    ['The hunter will go to Bogotá.', { trace: 60, mostRecentLender: 'luz' }],
    ['The hunter will leave Dakar.', { trace: 45, mostRecentLender: 'awa' }],
  ])('says "%s"', (sentence, changes) => {
    setup({ ...start, hunterCity: 'awa', ...changes });

    expect(button('End turn')).toHaveAccessibleDescription(new RegExp(sentence));
  });

  it('says who would be captured, and that it loses the mission', () => {
    setup(withCharacter(start, 'kai', { health: 1 }));

    expectForecast(
      'If you end the turn now: Kai takes 1 damage and is captured. That loses the mission.',
    );
  });

  it('warns after a Sync from 75% that ending the turn loses, and offers only Undo', async () => {
    const game: GameState = {
      ...start,
      trace: 75,
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    };
    const warning =
      'Trace is at 105%: ending the turn loses the mission. Undo to get back below 100%.';
    const user = setup(game);

    await user.click(button('Sync'));

    expectForecast(warning);
    // The warning gives the trace, so the Sync result leaves it out.
    expect(screen.getByRole('status').textContent).toBe(
      `${SYNC_LINE} Awa, Kai, Luz, and Emil advanced. ${warning}`,
    );

    await user.click(button('End turn'));
    expect(screen.getByRole('heading', { name: 'The hunter found all of you' })).toHaveFocus();
  });

  it.each<[number, number, string]>([
    [105, 1, 'Undo, or go quiet to get below 100%.'],
    [100, 1, 'Undo, or go quiet to get below 100%.'],
    [105, 0, 'Undo to get back below 100%.'],
    // One quiet move would leave it at 105%, which still loses.
    [120, 1, 'Undo to get back below 100%.'],
    [120, 2, 'Undo, or go quiet to get below 100%.'],
  ])('with trace %i and Focus %i advises only what would work', (trace, focus, advice) => {
    setup({ ...start, trace, focus });

    expectForecast(`Trace is at ${String(trace)}%: ending the turn loses the mission. ${advice}`);
    expect(endTurn({ ...start, trace, focus }).outcome.status).toBe('lost');
  });
});
