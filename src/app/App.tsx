import type { JSX } from 'react';
import { MissionScreen } from '@/features/mission';
import { ErrorBoundary } from './ErrorBoundary';
import './global.css';

export function App(): JSX.Element {
  return <ErrorBoundary>{(restarted) => <MissionScreen focusOnMount={restarted} />}</ErrorBoundary>;
}
