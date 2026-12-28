import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { createSession, type SessionState } from '../session/sessionReducer';
import { MissionScreen } from './MissionScreen';

const scene = (name: string) => within(screen.getByRole('region', { name }));
const awa = () => scene('Awa, Dakar');
const kai = () => scene('Kai, Taipei');
const luz = () => scene('Luz, Bogotá');
const emil = () => scene('Emil, Bern');
const button = (name: string) => screen.getByRole('button', { name });

function setup(game?: GameState): UserEvent {
  const initialSession: SessionState | undefined = game && {
    ...createSession(FIRST_CONTACT),
    game,
  };
  render(<MissionScreen {...(initialSession && { initialSession })} />);
  return userEvent.setup();
}

async function borrow(user: UserEvent, control: HTMLElement): Promise<void> {
  await user.click(control);
  await user.click(button('Confirm'));
}

function expectUnavailable(element: HTMLElement, reason: string): void {
  expect(element).toHaveAttribute('aria-disabled', 'true');
  expect(element).toHaveAccessibleDescription(reason);
  expect(element).not.toBeDisabled();
}

describe('MissionScreen at the start', () => {
  it('shows the title, the status and four scenes', () => {
    setup();

    expect(screen.getByRole('heading', { level: 1, name: 'First Contact' })).toBeVisible();
    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(screen.getByText('Focus 3 of 3')).toBeVisible();
    expect(screen.getByText('Trace 0%')).toBeVisible();
    expect(screen.getByText('Sync: no one is linked yet')).toBeVisible();
    expect(screen.getAllByRole('region')).toHaveLength(4);
    for (const get of [awa, kai, luz, emil]) {
      expect(get().getByText('Health 3 of 3')).toBeVisible();
      expect(get().getByRole('button', { name: 'Take cover' })).toBeVisible();
    }
  });

  it('shows each crisis, skill, step and strike timing', () => {
    setup();

    expect(kai().getByText('Ambushed after a match')).toBeVisible();
    expect(kai().getByText('Skill: Fight')).toBeVisible();
    expect(kai().getByText('Now: Fight')).toBeVisible();
    expect(kai().getByText('Next: Slip, Treat, Fight')).toBeVisible();
    expect(kai().getByText('Strike this turn')).toBeVisible();
    expect(awa().getByText('Strike in 1 turn')).toBeVisible();
    expect(luz().getByText('Strike in 2 turns')).toBeVisible();
    expect(emil().getByText('Strike in 3 turns')).toBeVisible();
  });

  it('explains every unavailable action below the scenes', () => {
    setup();

    expectUnavailable(button('Go quiet'), 'Trace -15% There is no trace to reduce.');
    expectUnavailable(
      button('Sync'),
      'Everyone advances, no damage, trace +30% Link all four characters first.',
    );
    expectUnavailable(button('Undo'), 'Nothing to undo.');
    expect(screen.getByText('Nothing to undo.')).toBeVisible();
  });
});

describe('MissionScreen focus on mount', () => {
  it('leaves focus alone unless asked', () => {
    setup();

    expect(document.body).toHaveFocus();
  });

  it('focuses the first scene when asked', () => {
    render(<MissionScreen focusOnMount />);

    expect(screen.getByRole('heading', { name: 'Awa, Dakar' })).toHaveFocus();
  });
});

describe('MissionScreen actions', () => {
  it('spends Focus on an own skill and restores it on undo', async () => {
    const user = setup();

    await user.click(kai().getByRole('button', { name: 'Use Fight' }));
    expect(screen.getByText('Focus 2 of 3')).toBeVisible();

    await user.click(button('Undo'));
    expect(screen.getByText('Focus 3 of 3')).toBeVisible();
    expect(kai().getByText('Now: Fight')).toBeVisible();
  });

  it('offers own skill or borrowing according to the current step', async () => {
    const user = setup();
    expect(awa().queryByRole('button', { name: /^Use/ })).not.toBeInTheDocument();

    await borrow(user, awa().getByRole('button', { name: 'Borrow Fight from Kai' }));

    expectUnavailable(
      awa().getByRole('button', { name: 'Use Treat' }),
      'Awa has already acted this turn.',
    );
    expect(awa().queryByRole('button', { name: /^Borrow/ })).not.toBeInTheDocument();
  });

  it('marks a lender as exposed and never dispatches an unavailable action', async () => {
    const user = setup();

    await borrow(user, luz().getByRole('button', { name: 'Borrow Hack from Emil' }));

    expect(emil().getByText('Exposed')).toBeVisible();
    expect(screen.getByText('Trace 15%')).toBeVisible();
    const useHack = emil().getByRole('button', { name: 'Use Hack' });
    await user.click(useHack);
    expectUnavailable(useHack, 'Emil has already lent this turn.');
    expect(emil().getByText('Emil has already lent this turn.')).toBeVisible();
    expect(screen.getByText('Focus 2 of 3')).toBeVisible();

    await user.click(button('Undo'));
    expect(emil().queryByText('Exposed')).not.toBeInTheDocument();
  });

  it('keeps focus on a button that becomes unavailable', async () => {
    const user = setup();
    const cover = kai().getByRole('button', { name: 'Take cover' });

    await user.click(cover);

    expect(kai().getByText('In cover')).toBeVisible();
    expectUnavailable(cover, 'No damage this turn Kai is already in cover.');
    expect(cover).toHaveFocus();
  });

  it.each([
    ['Kai, Taipei', 'Use Fight', '{Enter}'],
    // Borrowing is confirmed in the preview, whose first stop is Confirm.
    ['Awa, Dakar', 'Borrow Fight from Kai', '{Enter}{Tab}{Enter}'],
  ])('moves focus to the %s heading when %s is removed', async (name, action, keys) => {
    const user = setup();

    scene(name).getByRole('button', { name: action }).focus();
    await user.keyboard(keys);

    expect(scene(name).getByRole('heading', { name })).toHaveFocus();
  });
});

describe('MissionScreen borrow after borrow', () => {
  it('moves focus to the heading when one Borrow button replaces another', async () => {
    const user = setup(withCharacter(createGame(FIRST_CONTACT), 'kai', { stepsCleared: 1 }));

    kai().getByRole('button', { name: 'Borrow Slip from Luz' }).focus();
    await user.keyboard('{Enter}{Tab}{Enter}');

    expect(kai().getByRole('button', { name: 'Borrow Treat from Awa' })).toBeInTheDocument();
    expect(kai().getByRole('heading', { name: 'Kai, Taipei' })).toHaveFocus();
  });
});

describe('MissionScreen end turn', () => {
  const question = 'End turn without acting?';
  const confirmation = () => screen.queryByRole('dialog', { name: question });

  it('asks first when no Focus was spent', async () => {
    const user = setup();

    await user.click(button('End turn'));

    expect(confirmation()).toHaveFocus();
    expect(button('End turn anyway')).toBeVisible();
    expect(screen.getByText('Turn 1')).toBeVisible();
  });

  it('closes on Keep playing and returns focus to End turn', async () => {
    const user = setup();
    await user.click(button('End turn'));

    await user.click(button('Keep playing'));

    expect(confirmation()).not.toBeInTheDocument();
    expect(button('End turn')).toHaveFocus();
    expect(screen.getByText('Turn 1')).toBeVisible();
  });

  it('closes on Escape and returns focus to End turn', async () => {
    const user = setup();
    await user.click(button('End turn'));

    await user.keyboard('{Escape}');

    expect(confirmation()).not.toBeInTheDocument();
    expect(button('End turn')).toHaveFocus();
  });

  it('ends the turn on End turn anyway and leaves focus on End turn', async () => {
    const user = setup();
    await user.click(button('End turn'));

    await user.click(button('End turn anyway'));

    expect(screen.getByText('Turn 2')).toBeVisible();
    expect(kai().getByText('Health 2 of 3')).toBeVisible();
    expect(confirmation()).not.toBeInTheDocument();
    expect(button('End turn')).toHaveFocus();
  });

  it('does not confirm itself when Enter is pressed again', async () => {
    const user = setup();
    button('End turn').focus();

    await user.keyboard('{Enter}{Enter}{Enter}');

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(confirmation()).toBeInTheDocument();
  });

  it('advances only one turn on a double click', async () => {
    const user = setup();
    await user.click(kai().getByRole('button', { name: 'Use Fight' }));

    await user.dblClick(button('End turn'));

    expect(screen.getByText('Turn 2')).toBeVisible();
  });

  it('drops the question once the player acts instead', async () => {
    const user = setup();
    await user.click(button('End turn'));

    await user.click(kai().getByRole('button', { name: 'Use Fight' }));

    expect(confirmation()).not.toBeInTheDocument();
  });
});

describe('MissionScreen sync progress', () => {
  it.each<[string, GameState['links']]>([
    ['Sync: no one is linked yet', []],
    ['Sync: Luz and Emil linked. Awa and Kai still on their own.', [['luz', 'emil']]],
    ['Sync: Awa and Kai linked. Luz and Emil still on their own.', [['awa', 'kai']]],
    [
      'Sync: Luz and Emil not yet linked to Awa and Kai',
      [
        ['awa', 'kai'],
        ['luz', 'emil'],
      ],
    ],
    [
      'Sync: Emil not yet linked to Awa, Kai, and Luz',
      [
        ['awa', 'kai'],
        ['kai', 'luz'],
      ],
    ],
  ])('says "%s"', (line, links) => {
    setup({ ...createGame(FIRST_CONTACT), links });

    expect(screen.getByText(line)).toBeVisible();
  });

  it('says when sync is ready and when it has been used', async () => {
    const user = setup({
      ...createGame(FIRST_CONTACT),
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    });
    expect(screen.getByText('Sync: ready')).toBeVisible();

    await user.click(button('Sync'));

    expect(screen.getByText('Sync: already used')).toBeVisible();
    expectUnavailable(
      button('Sync'),
      'Everyone advances, no damage, trace +30% Sync can only be used once.',
    );
  });

  it.each([3, 2])('does not say ready below the %i Focus it needs', (syncFocus) => {
    setup({
      ...createGame({ ...FIRST_CONTACT, syncFocus }),
      focus: syncFocus - 1,
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    });

    expect(
      screen.getByText(`Sync: all four are linked, but it needs ${String(syncFocus)} Focus`),
    ).toBeVisible();
    expect(screen.queryByText('Sync: ready')).not.toBeInTheDocument();
  });
});

describe('MissionScreen action effects', () => {
  it('says what Take cover, Go quiet and Sync do while they are available', () => {
    setup({
      ...createGame(FIRST_CONTACT),
      trace: 30,
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    });

    const cover = kai().getByRole('button', { name: 'Take cover' });
    expect(cover).toHaveAccessibleDescription('No damage this turn');
    expect(kai().getByText('No damage this turn')).toBeVisible();
    expect(button('Go quiet')).toHaveAccessibleDescription('Trace -15%');
    expect(screen.getByText('Trace -15%')).toBeVisible();
    expect(button('Sync')).toHaveAccessibleDescription('Everyone advances, no damage, trace +30%');
    expect(screen.getByText('Everyone advances, no damage, trace +30%')).toBeVisible();
  });

  it('takes the effects and the trace marks from the mission', () => {
    const mission = { ...FIRST_CONTACT, quietTrace: 10, syncTrace: 25, hunterAt: 40, lossAt: 80 };
    setup(createGame(mission));

    expect(screen.getByText('Trace -10%')).toBeVisible();
    expect(screen.getByText('Everyone advances, no damage, trace +25%')).toBeVisible();
    expect(screen.getByText('40% hunter, 80% mission lost')).toBeVisible();
  });
});

describe('MissionScreen strikes', () => {
  const start = createGame(FIRST_CONTACT);
  const hunted: GameState = { ...start, trace: 60, mostRecentLender: 'awa', hunterCity: 'awa' };

  it('says a clear character is still about to be struck by the hunter', () => {
    setup(withCharacter(hunted, 'awa', { stepsCleared: 3 }));

    expect(awa().getByText('Crisis over')).toBeVisible();
    expect(awa().getByText('Hunter strike')).toBeVisible();
  });

  it('shows the strike where the hunter is going, not where it is', () => {
    setup({ ...hunted, mostRecentLender: 'emil' });

    expect(emil().getByText('Hunter strike')).toBeVisible();
    expect(awa().queryByText(/Hunter/)).not.toBeInTheDocument();
  });

  it('shows no hunter strike once the hunter is about to leave', async () => {
    const user = setup(hunted);
    expect(awa().getByText('Hunter strike')).toBeVisible();

    await user.click(button('Go quiet'));

    expect(awa().queryByText(/Hunter/)).not.toBeInTheDocument();
  });

  it('shows strikes that cover blocks, in place of the warnings', async () => {
    const user = setup({ ...hunted, turn: 2 });
    expect(awa().getByText('Strike this turn')).toBeVisible();

    await user.click(awa().getByRole('button', { name: 'Take cover' }));

    expect(awa().getByText('Strike blocked')).toBeVisible();
    expect(awa().getByText('Hunter blocked')).toBeVisible();
    expect(awa().getByText('In cover')).toBeVisible();
    expect(awa().queryByText('Strike this turn')).not.toBeInTheDocument();
    expect(awa().queryByText('Hunter strike')).not.toBeInTheDocument();
  });

  it('shows a strike that Sync blocks', async () => {
    const user = setup({
      ...start,
      links: [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ],
    });

    await user.click(button('Sync'));

    expect(kai().getByText('Strike blocked')).toBeVisible();
    expect(luz().getByText('Strike in 2 turns')).toBeVisible();
  });

  it('shows cover in place of exposure, which it cancels', async () => {
    const user = setup(withCharacter(start, 'emil', { activity: 'lent' }));
    expect(emil().getByText('Exposed')).toBeVisible();

    await user.click(emil().getByRole('button', { name: 'Take cover' }));

    expect(emil().getByText('In cover')).toBeVisible();
    expect(emil().queryByText('Exposed')).not.toBeInTheDocument();
  });
});

describe('MissionScreen clear characters and endings', () => {
  it('gives a clear character no skill buttons and no strikes', () => {
    setup(withCharacter(createGame(FIRST_CONTACT), 'awa', { stepsCleared: 3 }));

    expect(awa().getByText('Clear')).toBeVisible();
    expect(awa().getByText('Crisis over')).toBeVisible();
    expect(awa().queryByText(/strike/i)).not.toBeInTheDocument();
    expect(awa().getAllByRole('button')).toHaveLength(1);
  });

  it('replaces the board and actions with the summary, keeping the header', () => {
    setup({ ...createGame(FIRST_CONTACT), turn: 4, trace: 105, outcome: { status: 'won' } });

    expect(screen.getByRole('heading', { level: 1, name: 'First Contact' })).toBeVisible();
    expect(screen.getByText('Turn 4')).toBeVisible();
    expect(screen.getByText('Trace 105%')).toBeVisible();
    expect(screen.queryByText(/^Focus/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Sync:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Kai, Taipei' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Guidance' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'How to play',
      'New mission',
    ]);
  });
});

describe('MissionScreen worked example', () => {
  it('can be won in six turns', async () => {
    const user = setup();
    const act = async (get: typeof awa, name: string) => {
      const control = get().getByRole('button', { name });
      if (name.startsWith('Borrow')) await borrow(user, control);
      else await user.click(control);
    };
    const endTurn = async (trace: number, nextTurn: number) => {
      expect(screen.getByText(`Trace ${String(trace)}%`)).toBeVisible();
      await user.click(button('End turn'));
      expect(screen.getByText(`Turn ${String(nextTurn)}`)).toBeVisible();
    };

    await act(kai, 'Use Fight');
    await act(luz, 'Borrow Hack from Emil');
    await act(kai, 'Take cover');
    await endTurn(15, 2);

    await act(awa, 'Borrow Fight from Kai');
    await act(luz, 'Use Slip');
    await act(emil, 'Use Hack');
    await endTurn(30, 3);
    expect(awa().getByText('Health 2 of 3')).toBeVisible();

    await act(awa, 'Use Treat');
    await act(kai, 'Borrow Slip from Luz');
    await act(luz, 'Take cover');
    await endTurn(45, 4);
    expect(kai().getByText('Health 2 of 3')).toBeVisible();

    await user.click(button('Sync'));
    await endTurn(75, 5);
    expect(luz().getByText('Hunter strike')).toBeVisible();

    await act(kai, 'Use Fight');
    await act(emil, 'Borrow Treat from Awa');
    await act(awa, 'Take cover');
    await endTurn(90, 6);
    expect(awa().getByText('Hunter strike')).toBeVisible();

    await act(emil, 'Use Hack');
    expect(screen.getByRole('heading', { name: 'Everyone got out' })).toHaveFocus();
    expect(screen.getByText('Turns taken: 6')).toBeVisible();
  });
});
