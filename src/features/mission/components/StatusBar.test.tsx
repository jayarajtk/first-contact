import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import type { GameState } from '../rules/types';
import { StatusBar } from './StatusBar';

const start = createGame(FIRST_CONTACT);

/** The pictures in the bar, which screen readers get in words instead. */
function look(game: GameState, previewTrace: number | null = null) {
  const { container } = render(<StatusBar game={game} previewTrace={previewTrace} />);
  const width = (name: string) =>
    container.querySelector<HTMLElement>(`[data-part="${name}"]`)?.style.width ?? null;
  return {
    lit: container.querySelectorAll('[data-lit="true"]').length,
    dots: container.querySelectorAll('[data-lit]').length,
    eye: container.querySelector('[data-icon^="eye"]')?.getAttribute('data-icon'),
    fill: width('fill'),
    preview: width('preview'),
    groups: [...container.querySelectorAll('[data-group]')].map(
      (group) => group.querySelectorAll('svg[data-crop="face"]').length,
    ),
  };
}

it('puts out a dot for each Focus spent', () => {
  expect(look(start)).toMatchObject({ lit: 3, dots: 3 });
  expect(look({ ...start, focus: 1 })).toMatchObject({ lit: 1, dots: 3 });
});

it('opens the eye once the trace wakes the hunter', () => {
  expect(look({ ...start, trace: 45 })).toMatchObject({ eye: 'eyeClosed', fill: '45%' });
  expect(look({ ...start, trace: 50 })).toMatchObject({ eye: 'eye', fill: '50%' });
  expect(look({ ...start, trace: 120 })).toMatchObject({ fill: '100%' });
});

it('marks where a previewed borrow would take the trace, without claiming it', () => {
  expect(look(start, 15)).toMatchObject({ fill: '0%', preview: '15%' });
  expect(screen.getByText('Trace 0%')).toBeVisible();
  expect(look(start).preview).toBeNull();
});

it('joins the faces of people who are linked', () => {
  expect(look(start).groups).toEqual([1, 1, 1, 1]);
  const links: GameState['links'] = [
    ['awa', 'kai'],
    ['kai', 'luz'],
  ];
  expect(look({ ...start, links }).groups).toEqual([3, 1]);
});
