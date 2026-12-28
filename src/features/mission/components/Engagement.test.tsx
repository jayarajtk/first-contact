import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { GameState } from '../rules/types';
import { MissionScreen } from './MissionScreen';

const start = createGame(FIRST_CONTACT);
const show = (game: GameState = start, tutorial = false) =>
  render(<MissionScreen initialSession={{ game, undoStack: [] }} tutorial={tutorial} />);

const button = (name: string) => screen.getByRole('button', { name });
/** A whole press, as a pointer makes it. */
const press = (name: string) => {
  fireEvent.pointerDown(button(name));
  fireEvent.click(button(name));
};
const markOn = (name: string) => button(name).parentElement?.dataset.mark;
const drawn = (selector: string) => document.querySelector(selector);
const scene = (name: string) => screen.getByRole('region', { name });
const pass = (seconds: number) => {
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });
};

describe('the end of a turn', () => {
  it('plays each scene in turn, ending on whoever was hurt', () => {
    show();
    press('Use Fight');
    press('End turn');

    const beats = ['Awa, Dakar', 'Luz, Bogotá', 'Emil, Bern', 'Kai, Taipei'].map(
      (name) => scene(name).dataset.beat,
    );
    expect(beats).toEqual(['0', '1', '2', '3']);
    expect(scene('Kai, Taipei').querySelectorAll('[data-breaks="true"]')).toHaveLength(1);
    expect(drawn('[data-drawing="safe"]')).toBeNull();
  });

  it('says so over the board when nobody was hurt', () => {
    show(withCharacter({ ...start, focus: 2 }, 'kai', { covered: true }));
    press('End turn');
    expect(drawn('[data-drawing="safe"]')).toHaveTextContent('Everyone is safe');
    expect(screen.getByText(/Nobody was hurt/, { selector: '[role="status"] *' })).toBeVisible();
  });

  it('is skipped by any press, and leaves the results', () => {
    show({ ...start, focus: 2 });
    press('End turn');
    fireEvent.keyDown(document.body, { key: 'Enter', repeat: true });
    expect(drawn('[data-beat]')).not.toBeNull();

    fireEvent.pointerDown(document.body);
    expect(drawn('[data-beat], [data-hit="true"], [data-breaks="true"]')).toBeNull();
    expect(drawn('[data-effect="hit"]')).toHaveTextContent('-1');
  });

  it('is not played scene by scene during the tutorial', () => {
    show(start, true);
    expect(drawn('[data-beat]')).toBeNull();
  });
});

describe('spending Focus', () => {
  it('sends a dot for each Focus, and none for a move that costs nothing', () => {
    show();
    press('Use Fight');
    expect(drawn('[data-drawing="flight"]')?.children).toHaveLength(1);
    press('Undo');
    expect(drawn('[data-drawing="flight"]')).toBeNull();
  });

  it('sends nothing when motion is off', () => {
    show();
    fireEvent.click(screen.getByRole('switch', { name: 'Motion' }));
    press('Use Fight');
    expect(drawn('[data-drawing="flight"]')).toBeNull();
    expect(drawn('[data-paid="true"]')).toBeNull();
  });
});

describe('End turn', () => {
  it('stands out once the Focus is gone', () => {
    show();
    expect(markOn('End turn')).toBeUndefined();
    for (const name of ['Use Fight', 'Use Hack']) press(name);
    expect(markOn('End turn')).toBeUndefined();
    fireEvent.click(within(scene('Awa, Dakar')).getByRole('button', { name: 'Take cover' }));
    expect(markOn('End turn')).toBe('ready');
  });

  it('leaves it to the warning when it would lose the mission', () => {
    show(withCharacter({ ...start, focus: 0 }, 'kai', { health: 1 }));
    expect(markOn('End turn')).toBeUndefined();
    expect(drawn('[data-urgent="true"]')).toHaveTextContent('That loses the mission.');
  });
});

describe('someone who takes a long time', () => {
  beforeEach(() => {
    // Not animation frames: the tutorial's light follows the page on every one.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const suggested = () => document.querySelectorAll('[data-mark="suggested"]').length;
  const status = () => screen.getByRole('status').textContent;

  it('is shown one move after 20 seconds, up to three times, and told of it once', () => {
    show();
    pass(19);
    expect(suggested()).toBe(0);
    pass(2);
    expect(suggested()).toBe(1);
    expect(status()).toMatch(/^Suggestion: /);
    const said = screen.getByRole('status').firstChild;

    pass(60);
    expect(drawn('[data-nudge]')).toHaveAttribute('data-nudge', '3');
    expect(screen.getByRole('status').firstChild).toBe(said);
  });

  it('starts counting again on a press, and forgets the advice on a move', () => {
    show();
    pass(15);
    fireEvent.pointerDown(document.body);
    pass(15);
    expect(suggested()).toBe(0);
    pass(6);
    expect(suggested()).toBe(1);
    press('Use Fight');
    expect(suggested()).toBe(0);
  });

  it('is left alone in the tutorial', () => {
    show(start, true);
    pass(60);
    expect(suggested()).toBe(0);
  });

  it('is left alone over a question', () => {
    show();
    press('End turn');
    pass(60);
    expect(suggested()).toBe(0);
  });

  it('is left alone in another tab, and waits again on coming back', () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    show();
    pass(60);
    expect(suggested()).toBe(0);
    hidden.mockReturnValue(false);
    pass(21);
    expect(suggested()).toBe(1);
  });
});

it('shows how close each strike is by how people stand', () => {
  show(withCharacter(start, 'kai', { health: 1 }));
  const risks = [...document.querySelectorAll('[data-risk]')].map((picture) =>
    picture.getAttribute('data-risk'),
  );
  expect(risks).toEqual(['wary', 'critical', 'calm', 'calm']);
  expect(scene('Kai, Taipei')).toHaveTextContent('Now: could be caught');
});
