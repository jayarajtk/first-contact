import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { HINTS, SYNC_LINE } from '../content/copy';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { createSession } from '../session/sessionReducer';
import { MissionScreen } from './MissionScreen';

const scene = (name: string) => within(screen.getByRole('region', { name }));
const ren = () => scene('Ren, Osaka');
const button = (name: string) => screen.getByRole('button', { name });
const guide = () => within(screen.getByRole('group', { name: 'Guidance' }));
const announced = () => screen.getByRole('status');
const SOL_FIGHT = "Ren's knuckles ache in Osaka as Sol's fist slams the jammed vault latch free.";
const SOL_HACK = "Nils murmurs numbers in Oslo, and Sol's fingers punch them into the vault panel.";

function setup(game: GameState = createGame(FIRST_CONTACT)): UserEvent {
  render(<MissionScreen initialSession={{ ...createSession(FIRST_CONTACT), game }} />);
  return userEvent.setup();
}

async function borrowHack(user: UserEvent): Promise<void> {
  await user.click(scene('Sol, Lima').getByRole('button', { name: 'Borrow Hack from Nils' }));
  await user.click(button('Confirm'));
}

describe('borrowing feedback', () => {
  it('shows and announces the story, and describes the link', async () => {
    const user = setup();
    expect(screen.queryByRole('list', { name: 'Links' })).not.toBeInTheDocument();

    await borrowHack(user);

    expect(guide().getByText(SOL_HACK)).toBeVisible();
    expect(announced()).toHaveTextContent(SOL_HACK);
    const links = within(screen.getByRole('list', { name: 'Links' }));
    expect(links.getByRole('listitem')).toHaveTextContent('Sol and Nils are linked');
  });

  it('keeps the story through other moves', async () => {
    const user = setup();
    await borrowHack(user);

    await user.click(ren().getByRole('button', { name: 'Take cover' }));

    expect(guide().getByText(SOL_HACK)).toBeVisible();
    expect(announced()).not.toHaveTextContent(SOL_HACK);
  });

  it.each(['Undo', 'End turn'])('clears the story on %s', async (name) => {
    const user = setup();
    await borrowHack(user);

    await user.click(button(name));

    expect(screen.queryByText(SOL_HACK)).not.toBeInTheDocument();
  });

  it('announces only the story of a winning borrow, leaving the result to the summary', async () => {
    let game = createGame(FIRST_CONTACT);
    game = withCharacter(game, 'ada', { stepsCleared: 3 });
    game = withCharacter(game, 'ren', { stepsCleared: 4 });
    game = withCharacter(game, 'nils', { stepsCleared: 4 });
    game = withCharacter(game, 'sol', { stepsCleared: 2 });
    const user = setup(game);

    await user.click(scene('Sol, Lima').getByRole('button', { name: 'Borrow Fight from Ren' }));
    await user.click(button('Confirm'));

    expect(announced().textContent).toBe(SOL_FIGHT);
    expect(screen.getByRole('heading', { name: 'Everyone got out' })).toHaveFocus();
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('announces why an unavailable action did nothing', async () => {
    const user = setup();
    expect(announced()).toBeEmptyDOMElement();

    await user.click(button('Go quiet'));
    expect(announced()).toHaveTextContent('There is no trace to reduce.');

    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    expect(announced()).toHaveTextContent('Ren is already in cover.');
  });
});

describe('end of turn announcement', () => {
  it('politely says the new turn and who was hurt', async () => {
    const user = setup();
    await borrowHack(user);

    await user.click(button('End turn'));

    expect(announced()).toHaveTextContent('Turn 2. Ren took 1 damage.');
  });
});

describe('move announcements', () => {
  const heard = () => announced().textContent;

  it('says the result of Use, Take cover, Go quiet and Undo', async () => {
    const user = setup({ ...createGame(FIRST_CONTACT), trace: 30, focus: 4 });

    await user.click(ren().getByRole('button', { name: 'Use Fight' }));
    expect(heard()).toBe('Ren used Fight. Next is Slip.');

    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    expect(heard()).toBe('Ren is in cover.');

    await user.click(button('Go quiet'));
    expect(heard()).toBe('Trace is now 15%.');

    await user.click(button('Undo'));
    expect(heard()).toBe('Move undone. Focus 2, trace 30%.');
  });

  it('says when a character is clear', async () => {
    const user = setup(withCharacter(createGame(FIRST_CONTACT), 'ren', { stepsCleared: 3 }));

    await user.click(ren().getByRole('button', { name: 'Use Fight' }));

    expect(heard()).toBe('Ren used Fight and is clear.');
  });

  it('leaves a winning Use to the summary', async () => {
    let game = withCharacter(createGame(FIRST_CONTACT), 'ada', { stepsCleared: 3 });
    game = withCharacter(game, 'ren', { stepsCleared: 3 });
    game = withCharacter(game, 'sol', { stepsCleared: 3 });
    const user = setup(withCharacter(game, 'nils', { stepsCleared: 4 }));

    await user.click(button('Use Fight'));

    expect(heard()).toBe('');
  });
});

describe('the end of turn result on screen', () => {
  const RESULT = 'Turn 2. Ren took 1 damage.';

  it('is shown beside the second hint, and announced once', async () => {
    const user = setup();
    await borrowHack(user);

    await user.click(button('End turn'));

    expect(guide().getByText(RESULT)).toBeVisible();
    expect(guide().getByText(HINTS[2])).toBeVisible();
    expect(announced().textContent).toBe(`${RESULT} ${HINTS[2]}`);
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('stays through other moves until the next borrow', async () => {
    const user = setup();
    await user.click(ren().getByRole('button', { name: 'Use Fight' }));
    await user.click(button('End turn'));

    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    await user.click(button('Undo'));
    expect(guide().getByText(RESULT)).toBeVisible();

    await borrowHack(user);
    expect(guide().queryByText(RESULT)).not.toBeInTheDocument();
    expect(guide().getByText(SOL_HACK)).toBeVisible();
  });

  it('gives way to the Sync story', async () => {
    const user = setup({
      ...createGame(FIRST_CONTACT),
      links: [
        ['ada', 'ren'],
        ['ren', 'sol'],
        ['sol', 'nils'],
      ],
    });
    await user.click(ren().getByRole('button', { name: 'Use Fight' }));
    await user.click(button('End turn'));

    await user.click(button('Sync'));

    expect(guide().queryByText(RESULT)).not.toBeInTheDocument();
    expect(guide().getByText(SYNC_LINE)).toBeVisible();
  });
});

describe('first-turn hints', () => {
  const dismiss = () => screen.getByRole('button', { name: 'Dismiss hint' });
  async function endTurn(user: UserEvent): Promise<void> {
    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    await user.click(button('End turn'));
  }

  it('introduces borrowing, then exposure, then nothing', async () => {
    const user = setup();
    expect(guide().getByText(HINTS[1])).toBeVisible();

    await endTurn(user);
    expect(guide().getByText(HINTS[2])).toBeVisible();
    expect(screen.queryByText(HINTS[1])).not.toBeInTheDocument();

    await endTurn(user);
    expect(screen.queryByText(HINTS[2])).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dismiss hint' })).not.toBeInTheDocument();
  });

  it('stays dismissed, keeping focus', async () => {
    const user = setup();
    await user.click(ren().getByRole('button', { name: 'Take cover' }));

    await user.click(dismiss());
    expect(screen.queryByText(HINTS[1])).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Guidance' })).toHaveFocus();

    await user.click(button('Undo'));
    expect(screen.queryByText(HINTS[1])).not.toBeInTheDocument();

    await endTurn(user);
    await user.click(dismiss());
    expect(screen.queryByText(HINTS[2])).not.toBeInTheDocument();
  });

  it('shows the hint beside the story', async () => {
    const user = setup();

    await borrowHack(user);

    expect(guide().getByText(SOL_HACK)).toBeVisible();
    expect(guide().getByText(HINTS[1])).toBeVisible();
  });
});

describe('sync feedback', () => {
  const linked = (): GameState => ({
    ...createGame(FIRST_CONTACT),
    links: [
      ['ada', 'ren'],
      ['ren', 'sol'],
      ['sol', 'nils'],
    ],
  });

  it('shows the story and announces who advanced and the new trace', async () => {
    const user = setup(withCharacter(linked(), 'ada', { stepsCleared: 3 }));

    await user.click(button('Sync'));

    expect(guide().getByText(SYNC_LINE)).toBeVisible();
    expect(announced()).toHaveTextContent(
      `${SYNC_LINE} Ren, Sol, and Nils advanced. Trace is now 30%.`,
    );
  });

  it('announces a winning sync in one message', async () => {
    let game = linked();
    game = withCharacter(game, 'ada', { stepsCleared: 2 });
    game = withCharacter(game, 'ren', { stepsCleared: 3 });
    game = withCharacter(game, 'sol', { stepsCleared: 2 });
    game = withCharacter(game, 'nils', { stepsCleared: 3 });
    const user = setup(game);

    await user.click(button('Sync'));

    expect(announced().textContent).toBe(
      `${SYNC_LINE} Ada, Ren, Sol, and Nils advanced. Trace is now 30%.`,
    );
    expect(screen.getByRole('heading', { name: 'Everyone got out' })).toHaveFocus();
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('clears the sync story on undo', async () => {
    const user = setup(linked());
    await user.click(button('Sync'));

    await user.click(button('Undo'));

    expect(screen.queryByText(SYNC_LINE)).not.toBeInTheDocument();
  });
});

describe('the exposure hint', () => {
  it('is announced once, with the turn 2 result', async () => {
    const user = setup();
    await borrowHack(user);

    await user.click(button('End turn'));
    expect(announced()).toHaveTextContent(`Turn 2. Ren took 1 damage. ${HINTS[2]}`);

    await user.click(ren().getByRole('button', { name: 'Take cover' }));
    expect(announced()).not.toHaveTextContent(HINTS[2]);
    await user.click(button('End turn'));
    expect(announced()).toHaveTextContent('Turn 3.');
    expect(announced()).not.toHaveTextContent(HINTS[2]);
  });
});

describe('the list of links', () => {
  it('is not hidden from sighted players, who may have no lines to follow', async () => {
    const user = setup();

    await borrowHack(user);

    expect(screen.getByRole('list', { name: 'Links' })).not.toHaveClass('visually-hidden');
  });
});
