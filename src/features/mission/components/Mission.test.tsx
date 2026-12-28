import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { briefing } from '../content/copy';
import { FIRST_CONTACT } from '../rules/firstContact';
import { randomMission } from '../rules/randomMission';
import { suggestMove } from '../rules/solveMission';
import type { GameState } from '../rules/types';
import { saveMission, type Move } from '../session/savedMission';
import { createSession, sessionReducer } from '../session/sessionReducer';
import { addStars, readStars } from '../session/totalStars';
import { Mission } from './Mission';

afterEach(() => {
  localStorage.clear();
});

const begin = () => screen.getByRole('button', { name: 'Play without it' });
const firstScene = () => screen.queryByRole('heading', { name: 'Awa, Dakar' });

describe('the opening briefing', () => {
  it('comes before the board, with focus on its heading', () => {
    render(<Mission />);

    expect(screen.getByRole('heading', { level: 1, name: 'First Contact' })).toHaveFocus();
    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: 'Start tutorial' }),
      begin(),
    ]);
    expect(firstScene()).not.toBeInTheDocument();
  });

  it('sets the scene, the goal and both ways to lose in at most 45 words', () => {
    render(<Mission />);

    const paragraphs = briefing(FIRST_CONTACT);
    for (const text of paragraphs) expect(screen.getByText(text)).toBeVisible();
    const text = paragraphs.join(' ');
    expect(text).toMatch(/strangers.*headache.*hearing each other.*Meridian.*all four out/);
    expect(text).toMatch(/health reaches 0.*trace.*100%/);
    expect(text.split(/\s+/).length).toBeLessThanOrEqual(45);
  });

  it('introduces the four people with their skills', () => {
    render(<Mission />);

    expect(screen.getAllByRole('listitem').map((each) => each.textContent)).toEqual([
      'Awa, Dakar Treat',
      'Kai, Taipei Fight',
      'Luz, Bogotá Slip',
      'Emil, Bern Hack',
    ]);
  });

  it('leaves borrowing for the player to find', () => {
    expect(briefing(FIRST_CONTACT).join(' ')).not.toMatch(/borrow|lend|skill|link|sync/i);
  });

  it('gives way to turn 1 without the tutorial, with focus on the first scene', async () => {
    render(<Mission />);

    await userEvent.click(begin());

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(firstScene()).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Play without it' })).not.toBeInTheDocument();
  });

  it('is skipped for the next mission', async () => {
    const user = userEvent.setup();
    render(<Mission />);
    // Skipping the tutorial leaves its fixed mission on the board.
    await user.click(screen.getByRole('button', { name: 'Start tutorial' }));
    await user.click(screen.getByRole('button', { name: 'Skip tutorial' }));
    // Kai is struck on turns 1, 3 and 5, so five idle turns end the mission.
    for (let turn = 1; turn <= 5; turn += 1) {
      await user.click(screen.getByRole('button', { name: 'End turn' }));
      await user.click(screen.getByRole('button', { name: 'End turn anyway' }));
    }

    await user.click(screen.getByRole('button', { name: 'New mission' }));

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(firstScene()).toHaveFocus();
  });

  it('can be skipped, as after a restart', () => {
    render(<Mission skipBriefing />);

    expect(firstScene()).toHaveFocus();
  });
});

describe('coming back to the page', () => {
  const press = (name: string | RegExp) =>
    userEvent.click(screen.getAllByRole('button', { name })[0] ?? document.body);
  /** What the board says, in words. */
  const board = () => document.querySelector('[data-board]')?.textContent;

  it('continues the mission where it was, with its last move still there to undo', async () => {
    const { unmount } = render(<Mission />);
    await press('Play without it');
    await press('Take cover');
    await press('End turn');
    await press('Take cover');
    const before = board();
    unmount();

    render(<Mission />);
    await press('Continue from turn 2');
    expect(firstScene()).toHaveFocus();
    expect(board()).toBe(before);
    expect(screen.getByText('Focus 2 of 3')).toBeInTheDocument();
    await press('Undo');
    expect(screen.getByText('Focus 3 of 3')).toBeInTheDocument();
  });

  it('continues the tutorial at the same card', async () => {
    const { unmount } = render(<Mission />);
    await press('Start tutorial');
    await press('Next');
    const card = screen.getByRole('group', { name: 'Tutorial' }).textContent;
    unmount();

    render(<Mission />);
    await press('Continue from turn 1');
    expect(screen.getByRole('group', { name: 'Tutorial' })).toHaveTextContent(card, {
      normalizeWhitespace: false,
    });
  });

  it('can start afresh instead, which replaces the old mission', async () => {
    const cover = { type: 'play', action: { type: 'cover', target: 'kai' } } as const;
    const moves = [cover, { type: 'endTurn' }, { type: 'endTurn' }] as const;
    saveMission({ mission: FIRST_CONTACT, moves, lesson: null, best: 0 });
    const { unmount } = render(<Mission />);
    expect(screen.getByRole('button', { name: 'Continue from turn 3' })).toBeInTheDocument();
    await press('New mission');
    expect(screen.getByText('Turn 1')).toBeVisible();
    unmount();

    render(<Mission />);
    expect(screen.getByRole('button', { name: 'Continue from turn 1' })).toBeInTheDocument();
  });

  it('does not count the same stars again when a replay is continued', async () => {
    const mission = randomMission(null);
    let session = createSession(mission);
    const moves: Move[] = [];
    let last: GameState = session.game;
    while (session.game.outcome.status === 'playing') {
      const next = suggestMove(session.game);
      if (next === null) throw new Error('No suggestion.');
      const move: Move = next === 'endTurn' ? { type: 'endTurn' } : { type: 'play', action: next };
      last = session.game;
      moves.push(move);
      session = sessionReducer(session, move);
    }
    expect(session.game.outcome.status).toBe('won');
    addStars(3);
    saveMission({ mission, moves: moves.slice(0, -1), lesson: null, best: 3 });

    render(<Mission />);
    await press(`Continue from turn ${String(last.turn)}`);
    // The last move is whichever is left that wins.
    const names = [/^(Use|Borrow) /, 'Sync'].flatMap((name) =>
      screen.queryAllByRole('button', { name }),
    );
    for (const each of names) {
      if (each.isConnected && each.getAttribute('aria-disabled') !== 'true') {
        await userEvent.click(each);
        const confirm = screen.queryByRole('button', { name: 'Confirm' });
        if (confirm !== null) await userEvent.click(confirm);
      }
    }
    expect(screen.getByRole('heading', { name: 'Everyone got out' })).toBeInTheDocument();
    expect(readStars()).toBe(3);
  });

  it('offers nothing to continue after a mission has ended', async () => {
    const { unmount } = render(<Mission />);
    await press('Start tutorial');
    await press('Skip tutorial');
    for (let turn = 1; turn <= 5; turn += 1) {
      await press('End turn');
      await press('End turn anyway');
    }
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    unmount();

    render(<Mission />);
    expect(screen.queryByRole('button', { name: /^Continue/ })).not.toBeInTheDocument();
    expect(begin()).toBeInTheDocument();
  });
});
