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

// jsdom has neither scrolling nor modal dialogs. The browser tests cover the real ones.
Element.prototype.scrollIntoView = () => {
  // There is nowhere to scroll.
};
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

// Nor does it have media queries. Here the system asks for nothing special.
window.matchMedia = (media) =>
  Object.assign(new EventTarget(), {
    media,
    matches: false,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
  });
