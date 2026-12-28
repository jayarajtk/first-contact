import { render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { MissionScreen } from './MissionScreen';

let user: UserEvent;

const scene = (name: string) => screen.getByRole('region', { name });
const button = (name: string, within_ = document.body) =>
  within(within_).getByRole('button', { name });
/** Pictures are hidden from assistive technology, so they have no role to query. */
const drawn = (selector: string) => document.querySelectorAll(selector).length;

beforeEach(() => {
  user = userEvent.setup();
  render(<MissionScreen />);
});

describe('the warnings on the board', () => {
  it('frames only the scene that is about to be struck', () => {
    expect(scene('Kai, Taipei')).toHaveAttribute('data-imminent', 'true');
    for (const name of ['Awa, Dakar', 'Luz, Bogotá', 'Emil, Bern']) {
      expect(scene(name)).toHaveAttribute('data-imminent', 'false');
    }
  });

  it('puts the face of whoever would be hurt beside the forecast', async () => {
    const faces = () => {
      const forecast = screen.getByText(/^If you end the turn now/);
      return [...forecast.querySelectorAll('svg')].map((face) => face.getAttribute('data-skill'));
    };
    expect(faces()).toEqual(['fight']);

    await user.click(button('Take cover', scene('Kai, Taipei')));

    expect(faces()).toEqual([]);
    expect(scene('Kai, Taipei')).toHaveAttribute('data-imminent', 'false');
  });
});

describe('Escape with a label and a preview open', () => {
  it('closes the label first, then the preview', async () => {
    await user.click(button('Borrow Fight from Kai'));
    await user.hover(button('Take cover', scene('Luz, Bogotá')));

    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the preview at once when nothing else is showing', async () => {
    await user.click(button('Borrow Fight from Kai'));
    await user.hover(button('Cancel'));

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the label before the question about ending the turn', async () => {
    await user.click(button('End turn'));
    await user.hover(button('Take cover', scene('Luz, Bogotá')));

    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('cancelling a preview', () => {
  it('does not fire the last beam again', async () => {
    await user.click(button('Borrow Hack from Emil'));
    await user.click(button('Confirm'));
    expect(drawn('line[data-preview="false"]')).toBe(1);

    await user.click(button('Borrow Fight from Kai'));
    await user.click(button('Cancel'));

    expect(drawn('line[data-preview]')).toBe(0);
  });

  it('does not show the last hit again', async () => {
    await user.click(button('Use Hack'));
    await user.click(button('End turn'));
    expect(drawn('[data-effect="hit"]')).toBe(1);

    await user.click(button('Borrow Fight from Kai'));
    await user.click(button('Cancel'));

    expect(drawn('[data-effect]')).toBe(0);
  });
});
