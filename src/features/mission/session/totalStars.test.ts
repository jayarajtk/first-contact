import { afterEach, describe, expect, it, vi } from 'vitest';
import { addStars, readStars } from './totalStars';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('total stars', () => {
  it('start at none and add up', () => {
    expect(readStars()).toBe(0);
    expect(addStars(2)).toBe(2);
    expect(addStars(3)).toBe(5);
    expect(readStars()).toBe(5);
  });

  it.each(['', 'lots', '-4', '2.5', '1e999', '{"a":1}'])('ignore a stored %j', (stored) => {
    localStorage.setItem('first-contact.stars', stored);

    expect(readStars()).toBe(0);
    expect(addStars(1)).toBe(1);
  });

  it('do not stop the game where the browser stores nothing', () => {
    const refuse = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);

    expect(readStars()).toBe(0);
    expect(addStars(3)).toBe(3);
  });
});
