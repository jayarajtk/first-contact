import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest globals are off, so React Testing Library cannot register this itself.
afterEach(cleanup);

// jsdom has no layout and so no ResizeObserver. A test that needs sizes brings its own.
globalThis.ResizeObserver = class {
  observe(): void {
    // No layout, so there is never a size to report.
  }
  unobserve(): void {
    // Nothing is watched.
  }
  disconnect(): void {
    // Nothing is watched.
  }
};
