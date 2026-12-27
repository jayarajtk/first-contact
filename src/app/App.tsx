import type { JSX } from 'react';
import { Mission } from '@/features/mission';
import { ErrorBoundary } from './ErrorBoundary';
import './global.css';

export function App(): JSX.Element {
  return <ErrorBoundary>{(restarted) => <Mission skipBriefing={restarted} />}</ErrorBoundary>;
}
