import { render } from '@testing-library/react';
import type { JSX } from 'react';
import { describe, expect, test } from 'vitest';
import favicon from '../../../../public/favicon.svg?raw';
import { CRISES_OF } from '../rules/crises';
import { FIRST_CONTACT } from '../rules/firstContact';
import { CHARACTER_IDS, type CrisisId } from '../rules/types';
import { Backdrop } from './Backdrop';
import { Logo } from './Logo';
import { Person } from './Person';
import { Hunter, Threat } from './Threat';

function drawing(element: JSX.Element): SVGSVGElement {
  const { container } = render(element);
  const svg = container.querySelector('svg');
  if (svg === null) throw new Error('Nothing was drawn.');
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  return svg;
}

const skillOf = (id: (typeof CHARACTER_IDS)[number]) => FIRST_CONTACT.characters[id].skill;

const crises = CHARACTER_IDS.flatMap((id) => CRISES_OF[id]);

/** The reds in some markup, as the hex colours they are written in. */
function redsIn(markup: string): string[] {
  return [...markup.matchAll(/#([\da-f]{2})([\da-f]{2})([\da-f]{2})/gi)]
    .filter(([, red = '', green = '', blue = '']) => {
      const [r, g, b] = [red, green, blue].map((part) => parseInt(part, 16));
      return (r ?? 0) > 200 && (g ?? 0) < 110 && (b ?? 0) < 110;
    })
    .map(([colour]) => colour);
}

describe('the drawings', () => {
  test('every character looks different', () => {
    const people = CHARACTER_IDS.map(
      (id) => drawing(<Person id={id} skill={skillOf(id)} crop="body" />).innerHTML,
    );
    expect(new Set(people).size).toBe(CHARACTER_IDS.length);
  });

  test.each([
    ['place', (crisis) => <Backdrop crisis={crisis} />],
    ['danger', (crisis) => <Threat crisis={crisis} near={false} />],
  ] satisfies [string, (crisis: CrisisId) => JSX.Element][])(
    'every crisis has its own %s',
    (_, draw) => {
      expect(new Set(crises.map((crisis) => drawing(draw(crisis)).innerHTML)).size).toBe(12);
    },
  );

  test('a person wears the colour of their skill, whole or as a face', () => {
    for (const id of CHARACTER_IDS) {
      const body = drawing(<Person id={id} skill={skillOf(id)} crop="body" />);
      const face = drawing(<Person id={id} skill={skillOf(id)} crop="face" />);
      expect(body).toHaveAttribute('data-skill', skillOf(id));
      expect(face).toHaveAttribute('data-skill', skillOf(id));
      expect(face.getAttribute('viewBox')).not.toBe(body.getAttribute('viewBox'));
    }
  });

  test('a danger says whether it is near', () => {
    for (const crisis of crises) {
      expect(drawing(<Threat crisis={crisis} near />)).toHaveAttribute('data-near', 'true');
      expect(drawing(<Threat crisis={crisis} near={false} />)).toHaveAttribute(
        'data-near',
        'false',
      );
    }
  });

  test('the hunter looks like nobody else', () => {
    const others = crises.map((crisis) => drawing(<Threat crisis={crisis} near />).innerHTML);
    expect(others).not.toContain(drawing(<Hunter />).innerHTML);
  });
});

describe('red, which only ever means danger', () => {
  test('is in every danger', () => {
    for (const crisis of crises) {
      expect(redsIn(drawing(<Threat crisis={crisis} near />).innerHTML), crisis).not.toEqual([]);
    }
  });

  test('is in no person or place', () => {
    for (const id of CHARACTER_IDS) {
      expect(redsIn(drawing(<Person id={id} skill="treat" crop="body" />).innerHTML), id).toEqual(
        [],
      );
    }
    for (const crisis of crises) {
      expect(redsIn(drawing(<Backdrop crisis={crisis} />).innerHTML), crisis).toEqual([]);
    }
  });
});

test('the tab icon has the same shapes as the logo', () => {
  const paths = [...drawing(<Logo />).querySelectorAll('path')].map((path) =>
    path.getAttribute('d'),
  );
  expect(paths).toHaveLength(6);
  for (const path of paths) expect(favicon).toContain(`d="${String(path)}"`);
});
