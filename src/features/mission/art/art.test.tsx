import { render } from '@testing-library/react';
import type { JSX } from 'react';
import { describe, expect, test } from 'vitest';
import { FIRST_CONTACT } from '../rules/firstContact';
import { CHARACTER_IDS } from '../rules/types';
import { Backdrop } from './Backdrop';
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

describe('the drawings', () => {
  test.each([
    ['person', (id) => <Person id={id} skill={skillOf(id)} crop="body" />],
    ['danger', (id) => <Threat id={id} near={false} />],
    ['place', (id) => <Backdrop id={id} />],
  ] satisfies [string, (id: (typeof CHARACTER_IDS)[number]) => JSX.Element][])(
    'every character has their own %s',
    (_, draw) => {
      const drawings = CHARACTER_IDS.map((id) => drawing(draw(id)).innerHTML);
      expect(new Set(drawings).size).toBe(CHARACTER_IDS.length);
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
    for (const id of CHARACTER_IDS) {
      expect(drawing(<Threat id={id} near />)).toHaveAttribute('data-near', 'true');
      expect(drawing(<Threat id={id} near={false} />)).toHaveAttribute('data-near', 'false');
    }
  });

  test('the hunter looks like nobody else', () => {
    const others = CHARACTER_IDS.map((id) => drawing(<Threat id={id} near />).innerHTML);
    expect(others).not.toContain(drawing(<Hunter />).innerHTML);
  });
});

test('draws nobody in red, which only ever means danger', () => {
  for (const id of CHARACTER_IDS) {
    const { container } = render(<Person id={id} skill="treat" crop="body" />);
    const reds = [...container.innerHTML.matchAll(/#([\da-f]{2})([\da-f]{2})([\da-f]{2})/gi)]
      .filter(([, red = '', green = '', blue = '']) => {
        const [r, g, b] = [red, green, blue].map((part) => parseInt(part, 16));
        return (r ?? 0) > 200 && (g ?? 0) < 100 && (b ?? 0) < 100;
      })
      .map(([colour]) => colour);
    expect(reds, id).toEqual([]);
  }
});
