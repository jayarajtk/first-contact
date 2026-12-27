import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { App } from './App';
import { ErrorBoundary } from './ErrorBoundary';

const fault = vi.hoisted(() => ({ error: new Error('Boom'), active: false }));

// The mission is real; one of its parts can be made to throw on the next render.
vi.mock('@/features/mission/components/Announcer', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/features/mission/components/Announcer')>();
  return {
    Announcer: (props: Parameters<typeof original.Announcer>[0]) => {
      if (fault.active) throw fault.error;
      return <original.Announcer {...props} />;
    },
  };
});

let log: MockInstance<typeof console.error>;

beforeEach(() => {
  fault.active = false;
  const report = console.error.bind(console);
  // Only the error thrown on purpose is silenced. React and the boundary both report it.
  log = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!args.includes(fault.error)) report(...args);
  });
});

afterEach(() => {
  log.mockRestore();
});

function Broken(): never {
  throw fault.error;
}

describe('ErrorBoundary', () => {
  it('shows what is inside it when nothing breaks', () => {
    render(<ErrorBoundary>{() => <p>All well</p>}</ErrorBoundary>);

    expect(screen.getByText('All well')).toBeVisible();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('shows the recovery screen with focus on its heading, and logs the error', () => {
    render(<ErrorBoundary>{() => <Broken />}</ErrorBoundary>);

    expect(screen.getByRole('heading', { level: 1, name: 'Something broke' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Restart mission' })).toBeVisible();
    expect(log).toHaveBeenCalledWith(fault.error, expect.stringContaining('Broken'));
  });

  it('restarts the mission fresh, without the briefing and with focus on its first scene', async () => {
    const user = userEvent.setup();
    render(<App />);
    // Skipping the tutorial leaves its fixed mission on the board.
    await user.click(screen.getByRole('button', { name: 'Start tutorial' }));
    await user.click(screen.getByRole('button', { name: 'Skip tutorial' }));
    await user.click(screen.getByRole('button', { name: 'Use Fight' }));
    expect(screen.getByText('Focus 2 of 3')).toBeVisible();

    fault.active = true;
    await user.click(screen.getByRole('button', { name: 'End turn' }));
    expect(screen.getByRole('heading', { name: 'Something broke' })).toHaveFocus();

    fault.active = false;
    await user.click(screen.getByRole('button', { name: 'Restart mission' }));

    expect(screen.getByText('Turn 1')).toBeVisible();
    expect(screen.getByText('Focus 3 of 3')).toBeVisible();
    expect(screen.queryByText('Something broke')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ada, Lagos' })).toHaveFocus();
  });
});
