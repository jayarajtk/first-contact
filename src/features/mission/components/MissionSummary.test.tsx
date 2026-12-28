import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HINTS, SYNC_LINE } from '../content/copy';
import { createGame } from '../rules/createGame';
import { endTurn } from '../rules/endTurn';
import { FIRST_CONTACT } from '../rules/firstContact';
import { play, withCharacter } from '../rules/testHelpers';
import { CHARACTER_IDS, type CharacterId, type GameState } from '../rules/types';
import { createSession } from '../session/sessionReducer';
import { MissionScreen } from './MissionScreen';
import { MissionSummary } from './MissionSummary';

const LUZ_FIGHT = "Kai's knuckles ache in Taipei as Luz's fist dents the vault door.";
const start = createGame(FIRST_CONTACT);
const button = (name: string) => screen.getByRole('button', { name });
const heading = (name: string) => screen.getByRole('heading', { level: 2, name });

function show(game: GameState): void {
  render(<MissionSummary game={game} onStart={vi.fn()} />);
}

/** The last move of a mission: Luz borrows Fight from Kai. */
function won(changes: Partial<GameState> = {}): GameState {
  let game: GameState = { ...start, turn: 6, ...changes };
  game = withCharacter(game, 'awa', { stepsCleared: 3, health: 2 });
  game = withCharacter(game, 'kai', { stepsCleared: 4 });
  game = withCharacter(game, 'luz', { stepsCleared: 2 });
  game = withCharacter(game, 'emil', { stepsCleared: 4 });
  return play(game, { type: 'borrow', actor: 'luz', lender: 'kai' });
}

describe('MissionSummary after a win', () => {
  it('shows the result, turns, links and health left', () => {
    show(won());

    expect(heading('Everyone got out')).toHaveFocus();
    expect(screen.getByText('Turns taken: 6')).toBeVisible();
    const links = within(screen.getByRole('list', { name: 'Links made' }));
    expect(links.getByRole('listitem')).toHaveTextContent('Kai and Luz');
    expect(screen.getByText('Health left: Awa 2, Kai 3, Luz 3, Emil 3')).toBeVisible();
    expect(screen.queryByText(/Next time/)).not.toBeInTheDocument();
    expect(screen.queryByText(/already out/)).not.toBeInTheDocument();
  });

  it('shows the four characters by name and city', () => {
    show(won());

    for (const who of ['Awa, Dakar', 'Kai, Taipei', 'Luz, Bogotá', 'Emil, Bern']) {
      expect(screen.getByText(who)).toBeVisible();
    }
  });

  it('says when they got out ahead of the trace', () => {
    show(won({ trace: 90 }));

    expect(screen.getByText('The trace hit 105%, but they were already out.')).toBeVisible();
  });

  it('retells how they did it', () => {
    show(won());

    const told = within(screen.getByRole('region', { name: 'How they did it' }));
    expect(told.getByText(LUZ_FIGHT)).toBeVisible();
  });
});

describe('MissionSummary pictures', () => {
  /** What the picture of one person shows. */
  function look(id: CharacterId) {
    const scene = document.querySelector(`[data-scene="${id}"]`);
    if (scene === null) throw new Error(`There is no picture of ${id}.`);
    return {
      fate: scene.getAttribute('data-fate'),
      says: scene.textContent,
      danger: scene.querySelector('[data-near]') !== null,
      hunter: scene.querySelector('[data-drawing="hunter"]') !== null,
    };
  }

  it('shows everyone safe after a win, with no dangers and the links between them', () => {
    show(won());

    expect(look('awa')).toEqual({
      fate: 'safe',
      says: 'Awa, DakarSafe',
      danger: false,
      hunter: false,
    });
    for (const id of CHARACTER_IDS) expect(look(id)).toMatchObject({ fate: 'safe' });
    expect(document.querySelectorAll('line')).toHaveLength(1);
  });

  it('shows what caught someone, and the others without a word', () => {
    show(endTurn(withCharacter(start, 'kai', { health: 1 })));

    expect(look('kai')).toEqual({
      fate: 'captured',
      says: 'Kai, TaipeiCaptured',
      danger: true,
      hunter: false,
    });
    expect(look('awa')).toEqual({
      fate: 'left',
      says: 'Awa, Dakar',
      danger: false,
      hunter: false,
    });
    expect(document.querySelectorAll('line')).toHaveLength(0);
  });

  it('shows the hunter when that is who struck, with a crisis or alone', () => {
    const hunted: GameState = { ...start, trace: 60, mostRecentLender: 'emil' };
    show(endTurn(withCharacter(hunted, 'emil', { health: 1 })));
    expect(look('emil')).toMatchObject({ danger: false, hunter: true });
    cleanup();

    show(endTurn(withCharacter({ ...hunted, turn: 4 }, 'emil', { health: 1 })));
    expect(look('emil')).toMatchObject({ danger: true, hunter: true });
  });

  it('shows the hunter everywhere when the trace runs out', () => {
    show(endTurn({ ...start, trace: 105 }));

    for (const id of CHARACTER_IDS) {
      expect(look(id)).toMatchObject({ fate: 'found', danger: false, hunter: true });
    }
    expect(look('luz').says).toBe('Luz, BogotáFound');
  });
});

describe('MissionSummary after a trace loss', () => {
  it('explains the trace and advises going quiet', () => {
    show(endTurn({ ...start, turn: 4, trace: 105 }));

    expect(heading('The hunter found all of you')).toHaveFocus();
    expect(screen.getByText('Trace reached 100%.')).toBeVisible();
    expect(
      screen.getByText(
        'Next time, keep the trace under 100% when you end a turn. ' +
          'Sync adds 30%, so make room for it first.',
      ),
    ).toBeVisible();
    expect(screen.getByText('Turns taken: 4')).toBeVisible();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByText(/Health left/)).not.toBeInTheDocument();
  });
});

describe('MissionSummary advice numbers', () => {
  it('takes them from the mission', () => {
    const mission = { ...FIRST_CONTACT, lossAt: 90, syncTrace: 20, hunterAt: 60 };
    show(endTurn({ ...start, mission, trace: 90 }));

    expect(
      screen.getByText(
        'Next time, keep the trace under 90% when you end a turn. ' +
          'Sync adds 20%, so make room for it first.',
      ),
    ).toBeVisible();
    cleanup();

    const hunted: GameState = { ...start, mission, trace: 60, mostRecentLender: 'emil' };
    show(endTurn(withCharacter(hunted, 'emil', { health: 1 })));

    expect(
      screen.getByText('Next time, go quiet: below 60% trace the hunter leaves.'),
    ).toBeVisible();
  });
});

describe('MissionSummary after a capture', () => {
  const coverAdvice =
    'Next time, take cover for anyone about to be struck, by their crisis or the hunter.';
  const quietAdvice = 'Next time, go quiet: below 50% trace the hunter leaves.';
  const lenderAdvice = 'Next time, take cover for a lender who is about to be struck.';

  const advice = () => screen.getByText(/^Next time/).textContent;
  const hunting = (lender: CharacterId, turn = 1): GameState => ({
    ...start,
    turn,
    trace: 60,
    mostRecentLender: lender,
  });
  const weak = (game: GameState, id: CharacterId): GameState =>
    withCharacter(game, id, { health: 1 });

  it.each<[CharacterId, number, string]>([
    ['awa', 2, 'The armed men in the clinic reached Awa.'],
    ['kai', 1, 'The ambush after the match caught Kai.'],
    ['luz', 3, 'Luz ran out of air in the vault.'],
    ['emil', 4, 'The locked-down building closed in on Emil.'],
  ])('tells what happened to %s, and advises cover', (id, turn, sentence) => {
    show(endTurn(weak({ ...start, turn }, id)));

    const name = FIRST_CONTACT.characters[id].name;
    expect(
      screen.getByText(`${sentence} That did 1 damage and took the last of ${name}'s health.`),
    ).toBeVisible();
    expect(advice()).toBe(coverAdvice);
  });

  it('advises going quiet when the hunter alone struck', () => {
    show(endTurn(weak(hunting('emil'), 'emil')));

    expect(heading('Emil was captured')).toBeVisible();
    expect(
      screen.getByText(
        "The hunter struck Emil. That did 1 damage and took the last of Emil's health.",
      ),
    ).toBeVisible();
    expect(advice()).toBe(quietAdvice);
  });

  it('advises covering the lender when the captured one was exposed', () => {
    show(endTurn(withCharacter(hunting('luz', 3), 'luz', { activity: 'lent' })));

    expect(
      screen.getByText(
        'Luz ran out of air in the vault. The hunter struck at the same moment. ' +
          'Lending had left Luz exposed, which doubled the damage. ' +
          "That did 4 damage and took the last of Luz's health.",
      ),
    ).toBeVisible();
    expect(advice()).toBe(lenderAdvice);
  });

  it('advises cover, not quiet, when both strikes hit someone who was not exposed', () => {
    show(endTurn(weak(hunting('luz', 3), 'luz')));

    expect(
      screen.getByText(
        'Luz ran out of air in the vault. The hunter struck at the same moment. ' +
          "That did 2 damage and took the last of Luz's health.",
      ),
    ).toBeVisible();
    expect(advice()).toBe(coverAdvice);
  });

  it('advises cover when the hunter took one and a crisis took another', () => {
    show(endTurn(weak(weak(hunting('emil'), 'emil'), 'kai')));

    expect(heading('Kai and Emil were captured')).toBeVisible();
    expect(
      screen.getByText(/^The ambush after the match caught Kai\. .*Kai's health/),
    ).toBeVisible();
    expect(screen.getByText(/^The hunter struck Emil\. .*Emil's health/)).toBeVisible();
    expect(advice()).toBe(coverAdvice);
  });

  it('advises cover when only one of the captured was exposed', () => {
    const game = withCharacter(weak(hunting('emil'), 'kai'), 'emil', {
      health: 1,
      activity: 'lent',
    });
    show(endTurn(game));

    expect(heading('Kai and Emil were captured')).toBeVisible();
    expect(advice()).toBe(coverAdvice);
  });
});

describe('MissionSummary in the mission', () => {
  const dismissHint = () => screen.getByRole('button', { name: 'Dismiss hint' });

  it('announces a loss by focus alone', async () => {
    const user = userEvent.setup();
    const game = withCharacter(start, 'kai', { health: 1 });
    render(<MissionScreen initialSession={{ ...createSession(FIRST_CONTACT), game }} />);

    await user.click(button('End turn'));
    await user.click(button('End turn anyway'));

    expect(heading('Kai was captured')).toHaveFocus();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('starts over on Try again, with the hints back and nothing left behind', async () => {
    const user = userEvent.setup();
    render(<MissionScreen />);
    const kai = () => within(screen.getByRole('region', { name: 'Kai, Taipei' }));

    await user.click(dismissHint());
    await user.click(
      within(screen.getByRole('region', { name: 'Luz, Bogotá' })).getByRole('button', {
        name: 'Borrow Hack from Emil',
      }),
    );
    await user.click(button('Confirm'));
    // Kai is struck on turns 1, 3 and 5, so five quiet turns end the mission.
    await user.click(button('End turn'));
    await user.click(dismissHint());
    for (let turn = 2; turn <= 5; turn += 1) {
      await user.click(button('End turn'));
      await user.click(button('End turn anyway'));
    }
    expect(heading('Kai was captured')).toHaveFocus();

    await user.click(button('Try again'));

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(screen.getByText('Trace 0%')).toBeVisible();
    expect(kai().getByText('Health 3 of 3')).toBeVisible();
    expect(screen.getByText(HINTS[1])).toBeVisible();
    expect(screen.queryByText(/Emil murmurs/)).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('heading', { name: 'Awa, Dakar' })).toHaveFocus();

    await user.click(kai().getByRole('button', { name: 'Take cover' }));
    await user.click(button('End turn'));
    expect(screen.getByText(HINTS[2])).toBeVisible();
  });
});

describe('what to play next', () => {
  const steps = () =>
    CHARACTER_IDS.map((id) => {
      const { name, city } = FIRST_CONTACT.characters[id];
      return screen.getByRole('region', { name: `${name}, ${city}` }).textContent;
    });
  const lost: GameState = { ...start, outcome: { status: 'lost', reason: 'trace' } };

  it('offers the same mission or a new one after a loss', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<MissionScreen />);
    const first = steps();
    unmount();

    render(<MissionScreen initialSession={{ game: lost, undoStack: [] }} />);
    await user.click(button('Try again'));
    expect(steps()).toEqual(first);
  });

  it('gives a different mission each time', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<MissionScreen />);
    const first = steps();
    unmount();

    render(<MissionScreen initialSession={{ game: lost, undoStack: [] }} />);
    await user.click(button('New mission'));
    expect(steps()).not.toEqual(first);
    expect(screen.getByRole('heading', { name: 'Awa, Dakar' })).toHaveFocus();
  });

  it('offers only a new mission after a win', () => {
    render(
      <MissionScreen
        initialSession={{ game: { ...start, outcome: { status: 'won' } }, undoStack: [] }}
      />,
    );
    expect(button('New mission')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });
});

describe('MissionSummary story', () => {
  const summary = () => within(screen.getByRole('region', { name: 'Everyone got out' }));
  const nearlyOut = (luz: number, links: GameState['links'] = []): GameState => {
    let game: GameState = { ...start, links };
    game = withCharacter(game, 'awa', { stepsCleared: 3 });
    game = withCharacter(game, 'kai', { stepsCleared: 4 });
    game = withCharacter(game, 'luz', { stepsCleared: luz });
    return withCharacter(game, 'emil', { stepsCleared: 4 });
  };
  function setup(game: GameState) {
    render(<MissionScreen initialSession={{ ...createSession(FIRST_CONTACT), game }} />);
    return userEvent.setup();
  }

  it('shows the winning borrow, and announces it once', async () => {
    const user = setup(nearlyOut(2));

    await user.click(button('Borrow Fight from Kai'));
    await user.click(button('Confirm'));

    expect(summary().getByText(LUZ_FIGHT)).toBeVisible();
    expect(screen.getByRole('status').textContent).toBe(LUZ_FIGHT);
    expect(heading('Everyone got out')).not.toHaveAccessibleDescription(new RegExp(LUZ_FIGHT));
  });

  it('shows the winning Sync', async () => {
    const user = setup(
      nearlyOut(2, [
        ['awa', 'kai'],
        ['kai', 'luz'],
        ['luz', 'emil'],
      ]),
    );

    await user.click(button('Sync'));

    expect(summary().getByText(SYNC_LINE)).toBeVisible();
  });

  it('retells an earlier borrow after winning with an own skill, without announcing it', async () => {
    const user = setup(withCharacter(nearlyOut(2), 'emil', { stepsCleared: 3 }));
    await user.click(button('Borrow Fight from Kai'));
    await user.click(button('Confirm'));

    await user.click(button('Use Hack'));

    expect(heading('Everyone got out')).toHaveFocus();
    expect(summary().getByText(LUZ_FIGHT)).toBeVisible();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
