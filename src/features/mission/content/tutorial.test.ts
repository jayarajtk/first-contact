import { describe, expect, it } from 'vitest';
import { forecast, strikeOutlook } from '../rules/forecast';
import { FIRST_CONTACT } from '../rules/firstContact';
import { CHARACTER_IDS, type GameState } from '../rules/types';
import { createSession, sessionReducer } from '../session/sessionReducer';
import { HINTS } from './copy';
import { cardFor, TUTORIAL, type Card, type Stage, type TutorialStep } from './tutorial';

const STAGES: Stage[] = ['tap', 'tray', 'card', 'confirm'];

/** Every step with the game as it is when the player gets there, and the game they are left with. */
function playThrough(): { steps: { step: TutorialStep; game: GameState }[]; after: GameState } {
  let session = createSession(FIRST_CONTACT);
  const steps = TUTORIAL.map((step) => {
    const { game } = session;
    if (step.expects !== null) {
      const next = sessionReducer(session, step.expects);
      expect(next, 'the move is allowed').not.toBe(session);
      session = next;
    }
    return { step, game };
  });
  return { steps, after: session.game };
}

const { steps: played, after } = playThrough();
const cardsOf = (step: TutorialStep, game: GameState): Card[] =>
  STAGES.filter((stage) => stage !== 'confirm' || (step.expects !== null && step.confirm)).map(
    (stage) => cardFor(step, game, stage),
  );
const said = ({ title, why, notices }: Card) =>
  [title, why, ...notices.map(({ text }) => text)].join(' ');
const words = (text: string) => text.split(/\s+/).length;
const cards = played.flatMap(({ step, game }) => cardsOf(step, game));
/** The state on the card that starts with these words. */
const at = (start: string): GameState => {
  const found = played.find(({ step, game }) =>
    cardsOf(step, game).some(({ title, why }) => title === start || why.startsWith(start)),
  );
  if (found === undefined) throw new Error(`No card says ${start}`);
  return found.game;
};

describe('the tutorial moves', () => {
  it('leave a mission on turn 6 that can be won on turn 7', () => {
    expect(after.turn).toBe(6);
    expect(forecast(after).damage).toEqual({ awa: 0, kai: 0, luz: 0, emil: 0 });
    const left = { ...createSession(FIRST_CONTACT), game: after };
    const borrow = {
      type: 'play',
      action: { type: 'borrow', actor: 'emil', lender: 'awa' },
    } as const;
    const cover = { type: 'play', action: { type: 'cover', target: 'awa' } } as const;
    const use = { type: 'play', action: { type: 'use', actor: 'emil' } } as const;
    const endTurn = { type: 'endTurn' } as const;

    const won = [borrow, cover, endTurn, use].reduce(sessionReducer, left).game;
    expect(won.outcome.status).toBe('won');
    expect(won.turn).toBe(7);
    // The other way the last card gives.
    const quiet = { type: 'play', action: { type: 'quiet' } } as const;
    const quietly = [quiet, borrow, endTurn, use].reduce(sessionReducer, left).game;
    expect(quietly.outcome.status).toBe('won');
    // Why it says to do either.
    expect([borrow, endTurn].reduce(sessionReducer, left).game.outcome.status).toBe('lost');
  });

  it('use every kind of move', () => {
    const kinds = TUTORIAL.map(({ expects }) =>
      expects?.type === 'play' ? expects.action.type : expects?.type,
    );
    expect(new Set(kinds)).toEqual(
      new Set([undefined, 'use', 'borrow', 'cover', 'quiet', 'sync', 'endTurn']),
    );
  });
});

describe('the tutorial wording', () => {
  it('keeps every card to 40 words and two things to notice', () => {
    for (const card of cards) {
      expect(words(said(card)), said(card)).toBeLessThanOrEqual(40);
      expect(card.notices.length).toBeGreaterThanOrEqual(1);
      expect(card.notices.length).toBeLessThanOrEqual(2);
    }
  });

  it('never names a skill by its colour alone', () => {
    const skills = { orange: 'Fight', blue: 'Treat', purple: 'Slip', yellow: 'Hack' };
    for (const card of cards) {
      for (const [colour, skill] of Object.entries(skills)) {
        if (said(card).toLowerCase().includes(colour)) expect(said(card)).toContain(skill);
      }
    }
  });

  it('takes its numbers from the game', () => {
    const mission = { ...FIRST_CONTACT };
    const numbers = ['strikeDamage', 'exposedMultiplier', 'focusPerTurn', 'actionFocus'] as const;
    const percents = ['borrowTrace', 'syncTrace', 'syncFocus', 'hunterAt', 'lossAt'] as const;
    for (const key of [...numbers, ...percents, 'quietTrace'] as const) mission[key] = 7000;
    const other = { mission, focus: 7000, trace: 7000 };
    for (const { step, game } of played) {
      for (const card of cardsOf(step, { ...game, ...other })) {
        for (const number of said(card).match(/\d+/g) ?? []) {
          // 49,000,000 is the exposed damage: one of these numbers times another.
          expect(['7000', '49000000'], said(card)).toContain(number);
        }
      }
    }
  });
});

describe('what the tutorial says about the game', () => {
  const due = (game: GameState) =>
    CHARACTER_IDS.filter((id) => {
      const { localIn, hunter, blocked } = strikeOutlook(game, id);
      return (localIn === 0 || hunter) && !blocked;
    });

  it('is true of who is in danger', () => {
    expect(due(at('You have 1 Focus left'))).toEqual(['kai']);
    expect(due(at('Your Focus is spent'))).toEqual([]);
    expect(due(at('A new turn'))).toEqual(['awa']);
    expect(due(at('Two people in danger'))).toEqual(['kai', 'luz']);
    expect(forecast(at('Cover stops doubled')).damage).toEqual({ awa: 0, kai: 1, luz: 2, emil: 0 });
    expect(due(at('Four symbols for one move'))).toEqual(['awa', 'emil']);
    expect(due(at('Everyone moved at once'))).toEqual([]);
    expect(due(at('Not enough yet'))).toEqual(['kai', 'luz']);
    expect(due(at('The hunter lost you'))).toEqual(['kai']);
    expect(due(at('Kai is out'))).toEqual([]);
  });

  it('is true of the hunter', () => {
    expect(at('A new turn').hunterCity).toBeNull();
    expect(at('The hunter has found Luz').hunterCity).toBe('luz');
    expect(forecast(at('Not enough yet')).hunterCity).toBe('luz');
    expect(forecast(at('The hunter lost you')).hunterCity).toBeNull();
  });

  it('is true of the Focus', () => {
    expect(at('Your Focus is spent').focus).toBe(0);
    expect(at('You cleared three symbols').focus).toBe(0);
    expect(at('Sync needs').focus).toBe(0);
    expect(at('Sync used all').focus).toBe(0);
    expect(at('Kai is out').focus).toBe(0);
  });
});

it('keeps each hint to 15 words', () => {
  for (const hint of Object.values(HINTS)) expect(words(hint), hint).toBeLessThanOrEqual(15);
});
