import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type JSX } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';

const mission = vi.hoisted(() => ({ error: new Error('Boom'), broken: false }));

vi.mock('@/features/mission', () => ({
  MissionScreen: function FakeMissionScreen(): JSX.Element {
    const [moves, setMoves] = useState(0);
    if (mission.broken) throw mission.error;
    return (
      <main>
        <h2 tabIndex={-1}>Ada, Lagos</h2>
        <button
          type="button"
          onClick={() => {
            setMoves(moves + 1);
          }}
        >
          Moves: {moves}
        </button>
        <button
          type="button"
          onClick={() => {
            mission.broken = true;
            setMoves(moves + 1);
          }}
        >
          Break
        </button>
      </main>
    );
  },
}));

let log: MockInstance<typeof console.error>;

beforeEach(() => {
  mission.broken = false;
  const report = console.error.bind(console);
  // Only the error thrown on purpose is silenced. React and the boundary both report it.
  log = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!args.includes(mission.error)) report(...args);
  });
});

afterEach(() => {
  log.mockRestore();
});

function Broken(): never {
  throw mission.error;
}

describe('ErrorBoundary', () => {
  it('shows what is inside it when nothing breaks', () => {
    render(
      <ErrorBoundary>
        <p>All well</p>
      </ErrorBoundary>,
    );

    expect(screen.getByText('All well')).toBeVisible();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('shows the recovery screen with focus on its heading, and logs the error', () => {
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Something broke' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Restart mission' })).toBeVisible();
    expect(log).toHaveBeenCalledWith(mission.error, expect.stringContaining('Broken'));
  });

  it('restarts the mission fresh, with focus on its first scene', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Moves: 0' }));
    await user.click(screen.getByRole('button', { name: 'Break' }));
    expect(screen.getByRole('heading', { name: 'Something broke' })).toHaveFocus();

    mission.broken = false;
    await user.click(screen.getByRole('button', { name: 'Restart mission' }));

    expect(screen.getByRole('button', { name: 'Moves: 0' })).toBeVisible();
    expect(screen.queryByText('Something broke')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ada, Lagos' })).toHaveFocus();
  });
});
