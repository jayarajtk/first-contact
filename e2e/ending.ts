import { expect, type Page } from '@playwright/test';

/** Every link on the winning screen has its ends on the people it joins. */
export async function expectLinesToJoinPeople(page: Page): Promise<void> {
  const misses = await page.evaluate(() => {
    const people = [...document.querySelectorAll('[data-scene] [data-crop="body"]')];
    const ends = [...document.querySelectorAll('[data-ending] > svg circle')];
    return {
      people: people.length,
      ends: ends.length,
      astray: ends.filter((end) => {
        const { x, y, width, height } = end.getBoundingClientRect();
        const [across, down] = [x + width / 2, y + height / 2];
        return !people.some((each) => {
          const box = each.getBoundingClientRect();
          return (
            across > box.left && across < box.right && down > box.top + 5 && down < box.bottom - 5
          );
        });
      }).length,
    };
  });
  expect(misses).toEqual({ people: 4, ends: 4, astray: 0 });
}
