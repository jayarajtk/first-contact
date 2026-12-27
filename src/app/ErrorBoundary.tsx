import { Component, type ErrorInfo, type ReactNode } from 'react';
import styles from './ErrorBoundary.module.css';

type ErrorBoundaryProps = { children: ReactNode };
type ErrorBoundaryState = { failed: boolean };

const focusOnAttach = (element: HTMLElement | null) => {
  element?.focus();
};

/**
 * Shows a restart screen if anything inside it throws while rendering. It is the one class
 * component here because React offers no function component or hook that can catch errors.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // There is no server to report to, so the console is the only record.
    console.error(error, info.componentStack);
  }

  override componentDidUpdate(_: ErrorBoundaryProps, previous: ErrorBoundaryState): void {
    // The restart button is gone, so the first scene's heading takes over, as on Play again.
    if (previous.failed && !this.state.failed) {
      document.querySelector<HTMLElement>('h2[tabindex]')?.focus();
    }
  }

  private readonly restart = (): void => {
    this.setState({ failed: false });
  };

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;

    return (
      <main className={styles.screen}>
        <h1 ref={focusOnAttach} tabIndex={-1}>
          Something broke
        </h1>
        <p>The mission stopped unexpectedly. Restarting begins it again from turn 1.</p>
        <button type="button" className={styles.restart} onClick={this.restart}>
          Restart mission
        </button>
      </main>
    );
  }
}
