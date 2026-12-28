import { AxeBuilder } from '@axe-core/playwright';
import { devices, expect, test, type Page } from '@playwright/test';
import { followAll } from './tutorial';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** The browser's own text size, which the page's sizes and its size rules all follow. */
async function setTextSize(page: Page, pixels: number): Promise<void> {
  const session = await page.context().newCDPSession(page);
  await session.send('Page.enable');
  await session.send('Page.setFontSizes', { fontSizes: { standard: pixels } });
}

/** No words or buttons past the edge of the window, or of the button they are in. */
async function expectNothingCutOff(page: Page): Promise<void> {
  const cut = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    const found = scrollWidth > clientWidth ? [`the page is ${String(scrollWidth)} wide`] : [];
    for (const each of document.querySelectorAll<HTMLElement>('main *')) {
      if (each.closest('svg, .visually-hidden') !== null) continue;
      if (getComputedStyle(each).clipPath !== 'none') continue;
      const { left, right, width } = each.getBoundingClientRect();
      const words = [...each.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim() !== '',
      );
      const outside = width > 0 && (left < -1 || right > clientWidth + 1);
      const spills =
        each.tagName === 'BUTTON' &&
        (each.scrollWidth > each.clientWidth + 1 || each.scrollHeight > each.clientHeight + 1);
      if ((words && outside) || spills) found.push(each.textContent);
    }
    return found;
  });
  expect(cut).toEqual([]);
}

/** The name, health, steps and warning of each scene lie clear of one another. */
async function expectSignsApart(page: Page): Promise<void> {
  const overlaps = await page.evaluate(() =>
    [...document.querySelectorAll('main section')].flatMap((scene) => {
      const signs = [
        scene.querySelector('h2'),
        scene.querySelector('[data-light$=".hearts"], [class*="hearts"]'),
        scene.querySelector('[class*="steps"]'),
        scene.querySelector('[class*="badge"]'),
      ].filter((sign) => sign !== null);
      if (signs.length !== 4) return ['a sign is missing'];
      const boxes = signs.map((sign) => sign.getBoundingClientRect());
      return boxes.flatMap((a, index) =>
        boxes
          .slice(index + 1)
          .filter(
            (b) =>
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
          )
          .map(() => scene.querySelector('h2')?.textContent ?? ''),
      );
    }),
  );
  expect(overlaps).toEqual([]);
}

async function expectNoViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const CASES = [
  { name: 'a phone at 200% text', width: 390, height: 664, text: 32, phone: true },
  { name: 'a phone at 150% text', width: 390, height: 664, text: 24, phone: true },
  { name: 'the smallest phone at 200% text', width: 320, height: 568, text: 32, phone: true },
  { name: 'a phone on its side at 200% text', width: 844, height: 390, text: 32, phone: true },
  { name: 'a phone at 200% zoom', width: 195, height: 332, text: 16, phone: true },
  { name: 'a desktop at 200% text', width: 1280, height: 800, text: 32, phone: false },
  { name: 'the smallest phone', width: 320, height: 568, text: 16, phone: true },
];

for (const { name, width, height, text, phone } of CASES) {
  test.describe(name, () => {
    test.use({
      viewport: { width, height },
      ...(phone ? { userAgent: devices['Pixel 7'].userAgent, isMobile: true, hasTouch: true } : {}),
    });
    test.beforeEach(async ({ page, browserName }) => {
      test.skip(
        text !== 16 && browserName !== 'chromium',
        'Only Chromium can be told a text size.',
      );
      if (text !== 16) await setTextSize(page, text);
      await page.goto('/');
    });

    test('nothing is cut off from the opening page to a loss', async ({ page }) => {
      await expectNothingCutOff(page);
      await button(page, 'Start tutorial').click();
      await button(page, 'Skip tutorial').click();
      await expectNothingCutOff(page);
      await expectSignsApart(page);
      await expectNoViolations(page);

      const show = button(page, "Show Luz's moves");
      if ((await show.count()) > 0) await show.click();
      await button(page, 'Borrow Hack from Emil').click();
      await expectNothingCutOff(page);
      await button(page, 'Cancel').click();

      await button(page, 'How to play').click();
      await expectNothingCutOff(page);
      await button(page, 'Close').click();

      while ((await button(page, 'Try again').count()) === 0) {
        await button(page, 'End turn').click();
        await expectNothingCutOff(page);
        await button(page, 'End turn anyway').click();
      }
      await expectNothingCutOff(page);
      await expectNoViolations(page);
    });

    test('the tutorial can be followed to its end, and the mission won', async ({ page }) => {
      await button(page, 'Start tutorial').click();
      // A click fails if a card lies over the button it asks for.
      await followAll(page, (target) => target.click());
      await expect(page.getByRole('group', { name: 'Tutorial' })).toHaveCount(0);
      await expectNothingCutOff(page);
    });
  });
}

test('the smallest phone shows its whole board at once, with every face in the Sync part', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await button(page, 'Play without it').click();
  const { scrollHeight, faces } = await page.evaluate(() => ({
    scrollHeight: document.documentElement.scrollHeight,
    faces: [...document.querySelectorAll('[data-light="sync"] svg')].map(
      (face) => face.getBoundingClientRect().right,
    ),
  }));
  expect(scrollHeight).toBeLessThanOrEqual(568);
  expect(faces).toHaveLength(4);
  const help = await button(page, 'How to play').boundingBox();
  expect(Math.max(...faces)).toBeLessThanOrEqual(help?.x ?? 0);
});
