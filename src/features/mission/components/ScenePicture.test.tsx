import { render } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it } from 'vitest';
import { createGame } from '../rules/createGame';
import { FIRST_CONTACT } from '../rules/firstContact';
import { withCharacter } from '../rules/testHelpers';
import type { CharacterId, GameState } from '../rules/types';
import { ScenePicture } from './ScenePicture';

/** What the picture of one character shows, as a player would list it. */
type Extras = Partial<ComponentProps<typeof ScenePicture>>;

function look(game: GameState, id: CharacterId, extras: Extras = {}) {
  const { container } = render(<ScenePicture game={game} id={id} {...extras} />);
  const root = container.firstElementChild;
  if (root === null) throw new Error('There is no picture.');
  const count = (selector: string) => root.querySelectorAll(selector).length;
  return {
    hidden: root.getAttribute('aria-hidden'),
    steps: [...root.querySelectorAll('li')].map((each) => each.textContent),
    large: root.querySelector('[data-size="large"]')?.getAttribute('data-skill') ?? null,
    result: root.querySelector('[data-effect]')?.textContent ?? null,
    hearts: count('[data-full="true"]'),
    danger: root.querySelector('[data-near]')?.getAttribute('data-near') ?? null,
    badge: root.querySelector('[data-imminent]')?.textContent ?? null,
    imminent: root.querySelector('[data-imminent]')?.getAttribute('data-imminent') ?? null,
    exposed: count('[data-drawing="cracks"]') === 1,
    double: root.textContent.includes('x2'),
    covered: count('[data-drawing="shield"]') === 1,
    hunter: count('[data-drawing="hunter"]') === 1,
    tick: count('[data-icon="tick"]') === 1,
  };
}

const start = createGame(FIRST_CONTACT);
const steps = FIRST_CONTACT.characters.kai.steps.length;
const hunted: GameState = {
  ...withCharacter(start, 'kai', { stepsCleared: steps }),
  trace: 60,
  mostRecentLender: 'kai',
};

describe('ScenePicture', () => {
  it('shows someone about to be struck', () => {
    expect(look(start, 'kai')).toEqual({
      hidden: 'true',
      steps: ['Fight', 'Slip', 'Treat', 'Fight'],
      large: 'fight',
      result: null,
      hearts: 3,
      danger: 'true',
      badge: 'Now',
      imminent: 'true',
      exposed: false,
      double: false,
      covered: false,
      hunter: false,
      tick: false,
    });
  });

  it('keeps a later danger further away', () => {
    expect(look(start, 'awa')).toMatchObject({ danger: 'false', badge: 'In 1', imminent: 'false' });
  });

  it('empties a heart for each health lost', () => {
    expect(look(withCharacter(start, 'kai', { health: 1 }), 'kai').hearts).toBe(1);
  });

  it('shows a lender as breakable', () => {
    const lent = withCharacter(start, 'kai', { activity: 'lent' });
    expect(look(lent, 'kai')).toMatchObject({ exposed: true, double: true, badge: 'Now' });
  });

  it('shows cover instead of the exposure it cancels', () => {
    const covered = withCharacter(start, 'kai', { activity: 'lent', covered: true });
    expect(look(covered, 'kai')).toMatchObject({
      covered: true,
      exposed: false,
      double: false,
      badge: 'Blocked',
      imminent: 'false',
    });
  });

  it('shows what the last turn did', () => {
    expect(look(start, 'kai', { effect: { type: 'hit', damage: 2, by: ['crisis'] } }).result).toBe(
      '-2',
    );
    expect(look(start, 'kai', { effect: { type: 'blocked', by: ['crisis'] } }).result).toBe(
      'Blocked',
    );
    expect(look(start, 'kai', { effect: { type: 'cleared' } }).result).toBeNull();
  });

  it('draws the move someone makes, and which danger lunges', () => {
    const { container } = render(
      <ScenePicture
        game={hunted}
        id="kai"
        move="treat"
        effect={{ type: 'hit', damage: 1, by: ['hunter'] }}
      />,
    );
    expect(container.querySelector('[data-move="treat"]')).not.toBeNull();
    expect(container.querySelector('[data-drawing="treat"]')).not.toBeNull();
    expect(container.querySelectorAll('[data-lunge="true"]')).toHaveLength(1);
    expect(container.querySelector('[data-lunge="true"] [data-drawing="hunter"]')).not.toBeNull();
  });

  it('warns about lending in place of the last hit, as both sit over the head', () => {
    const extras: Extras = {
      effect: { type: 'hit', damage: 1, by: ['crisis'] },
      aboutToLend: true,
    };
    expect(look(start, 'kai', extras)).toMatchObject({ exposed: true, double: true, result: null });
  });

  it('takes the danger away once someone is clear', () => {
    const clear = withCharacter(start, 'kai', { stepsCleared: steps });
    expect(look(clear, 'kai')).toMatchObject({ steps: [], danger: null, badge: null, tick: true });
  });

  it('still warns someone who is clear but hunted', () => {
    expect(look(hunted, 'kai')).toMatchObject({
      tick: true,
      hunter: true,
      danger: null,
      badge: 'Now',
      imminent: 'true',
    });
  });
});
