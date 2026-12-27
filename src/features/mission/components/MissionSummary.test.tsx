import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HINTS } from '../content/copy';
import { createGame } from '../rules/createGame';
import { endTurn } from '../rules/endTurn';
import { FIRST_CONTACT } from '../rules/firstContact';
import { play, withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { createSession } from '../session/sessionReducer';
import { MissionScreen } from './MissionScreen';
import { MissionSummary } from './MissionSummary';

const start = createGame(FIRST_CONTACT);
const button = (name: string) => screen.getByRole('button', { name });
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });

function show(game: GameState): void {
  render(<MissionSummary game={game} onRestart={vi.fn()} />);
}

/** The last move of a mission: Sol borrows Fight from Ren. */
function won(changes: Partial<GameState> = {}): GameState {
  let game: GameState = { ...start, turn: 6, ...changes };
  game = withCharacter(game, 'ada', { stepsCleared: 3, health: 2 });
  game = withCharacter(game, 'ren', { stepsCleared: 4 });
  game = withCharacter(game, 'sol', { stepsCleared: 2 });
  game = withCharacter(game, 'nils', { stepsCleared: 4 });
  return play(game, { type: 'borrow', actor: 'sol', lender: 'ren' });
}

describe('MissionSummary after a win', () => {
  it('shows the result, turns, links and health left', () => {
    show(won());

    expect(heading('Everyone got out')).toHaveFocus();
    expect(screen.getByText('All four cleared every step.')).toBeVisible();
    expect(screen.getByText('None of them could have done it alone.')).toBeVisible();
    expect(screen.getByText('Turns taken: 6')).toBeVisible();
    expect(screen.getByText('Links made: 1')).toBeVisible();
    const links = within(screen.getByRole('list', { name: 'Links made' }));
    expect(links.getByRole('listitem')).toHaveTextContent('Ren and Sol');
    expect(screen.getByText('Health left: Ada 2, Ren 3, Sol 3, Nils 3')).toBeVisible();
    expect(screen.queryByText(/Next time/)).not.toBeInTheDocument();
    expect(screen.queryByText(/already out/)).not.toBeInTheDocument();
  });

  it('says when they got out ahead of the trace', () => {
    show(won({ trace: 90 }));

    expect(screen.getByText('The trace hit 105%, but they were already out.')).toBeVisible();
  });

  it('describes the heading with what decided it, so focus reads it once', () => {
    show(won());

    expect(heading('Everyone got out')).toHaveAccessibleDescription(
      'All four cleared every step. None of them could have done it alone.',
    );
  });
});

describe('MissionSummary after a trace loss', () => {
  it('explains the trace and advises going quiet', () => {
    show(endTurn({ ...start, turn: 4, trace: 105 }));

    expect(heading('The hunter found all of you')).toHaveFocus();
    expect(screen.getByText('Trace reached 100%.')).toBeVisible();
    expect(
      screen.getByText('Next time, go quiet before ending a turn at 100% trace.'),
    ).toBeVisible();
    expect(screen.getByText('Turns taken: 4')).toBeVisible();
    expect(screen.getByText('Links made: 0')).toBeVisible();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByText(/Health left/)).not.toBeInTheDocument();
  });
});

describe('MissionSummary after a capture', () => {
  const coverAdvice = 'Next time, take cover for anyone marked Strike this turn.';
  const quietAdvice = 'Next time, go quiet: below 50% trace the hunter leaves.';
  const exposedAdvice = 'Next time, take cover for a lender who is about to be struck.';

  it('blames the own crisis', () => {
    show(endTurn(withCharacter(start, 'ren', { health: 1 })));

    expect(heading('Ren was captured')).toHaveFocus();
    expect(screen.getByText("Ren's own crisis struck.")).toBeVisible();
    expect(screen.getByText(coverAdvice)).toBeVisible();
  });

  it('blames the hunter', () => {
    const game: GameState = { ...start, trace: 50, mostRecentLender: 'nils' };
    show(endTurn(withCharacter(game, 'nils', { health: 1 })));

    expect(heading('Nils was captured')).toBeVisible();
    expect(screen.getByText('The hunter struck Nils.')).toBeVisible();
    expect(screen.getByText(quietAdvice)).toBeVisible();
  });

  it('blames both strikes and says exposure doubled them', () => {
    const game: GameState = { ...start, turn: 3, trace: 60, mostRecentLender: 'sol' };
    show(endTurn(withCharacter(game, 'sol', { activity: 'lent' })));

    expect(
      screen.getByText(
        "Sol's own crisis and the hunter both struck. " +
          'Lending had left Sol exposed, which doubled the damage.',
      ),
    ).toBeVisible();
    expect(screen.getByText(exposedAdvice)).toBeVisible();
  });

  it('names everyone captured, with one line of advice', () => {
    let game: GameState = { ...start, trace: 50, mostRecentLender: 'nils' };
    game = withCharacter(game, 'ren', { health: 1 });
    game = withCharacter(game, 'nils', { health: 1 });
    show(endTurn(game));

    expect(heading('Ren and Nils were captured')).toBeVisible();
    expect(screen.getByText("Ren's own crisis struck.")).toBeVisible();
    expect(screen.getByText('The hunter struck Nils.')).toBeVisible();
    expect(screen.getAllByText(/Next time/)).toHaveLength(1);
  });
});

describe('MissionSummary in the mission', () => {
  const dismissHint = () => screen.getByRole('button', { name: 'Dismiss hint' });

  it('announces a loss by focus alone', async () => {
    const user = userEvent.setup();
    const game = withCharacter(start, 'ren', { health: 1 });
    render(<MissionScreen initialSession={{ ...createSession(FIRST_CONTACT), game }} />);

    await user.click(button('End turn'));
    await user.click(button('End turn anyway'));

    expect(heading('Ren was captured')).toHaveFocus();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('starts over on Play again, with the hints back and nothing left behind', async () => {
    const user = userEvent.setup();
    render(<MissionScreen />);
    const ren = () => within(screen.getByRole('region', { name: 'Ren, Osaka' }));

    await user.click(dismissHint());
    await user.click(
      within(screen.getByRole('region', { name: 'Sol, Lima' })).getByRole('button', {
        name: 'Borrow Hack from Nils',
      }),
    );
    await user.click(button('Confirm'));
    // Ren is struck on turns 1, 3 and 5, so five quiet turns end the mission.
    await user.click(button('End turn'));
    await user.click(dismissHint());
    for (let turn = 2; turn <= 5; turn += 1) {
      await user.click(button('End turn'));
      await user.click(button('End turn anyway'));
    }
    expect(heading('Ren was captured')).toHaveFocus();

    await user.click(button('Play again'));

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(screen.getByText('Trace 0%')).toBeVisible();
    expect(ren().getByText('Health 3 of 3')).toBeVisible();
    expect(screen.getByText(HINTS[1])).toBeVisible();
    expect(screen.queryByText(/Nils murmurs/)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('heading', { name: 'Ada, Lagos' })).toHaveFocus();

    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    await user.click(button('End turn'));
    expect(screen.getByText(HINTS[2])).toBeVisible();
  });
});
