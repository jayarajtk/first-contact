import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { briefing } from '../content/copy';
import { FIRST_CONTACT } from '../rules/firstContact';
import { Mission } from './Mission';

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
