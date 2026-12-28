import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Icon } from '../features/mission/art/Icon';
import styles from './ErrorBoundary.module.css';

type ErrorBoundaryProps = {
  /** `restarted` is true once the player has restarted, so the content can take the focus. */
  children: (restarted: boolean) => ReactNode;
};
type ErrorBoundaryState = { failed: boolean; restarted: boolean };

const focusOnAttach = (element: HTMLElement | null) => {
  element?.focus();
};

/**
 * Shows a restart screen if anything inside it throws while rendering. It is the one class
 * component here because React offers no function component or hook that can catch errors.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { failed: false, restarted: false };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // There is no server to report to, so the console is the only record.
    console.error(error, info.componentStack);
  }

  private readonly restart = (): void => {
    this.setState({ failed: false, restarted: true });
  };

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children(this.state.restarted);

    return (
      <main className={styles.screen}>
        <h1 ref={focusOnAttach} tabIndex={-1}>
          Something broke
        </h1>
        <p>The mission stopped unexpectedly. Restarting begins a new one.</p>
        <button
          type="button"
          className={`with-icon ${styles.restart ?? ''}`}
          onClick={this.restart}
        >
          <Icon name="again" />
          Restart mission
        </button>
      </main>
    );
  }
}
