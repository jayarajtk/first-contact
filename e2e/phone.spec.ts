import { AxeBuilder } from '@axe-core/playwright';
import { devices, expect, test, type Locator, type Page } from '@playwright/test';
import { expectLinesToJoinPeople } from './ending';
import { pressTab } from './keyboard';
import { CARDS, doublePressAll, followAll } from './tutorial';

const SIZES = [
  { width: 360, height: 640 },
  { width: 390, height: 664 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  // A phone on its side with the browser's own bars showing.
  { width: 667, height: 331 },
];
const NAMES = ['Awa, Dakar', 'Kai, Taipei', 'Luz, Bogotá', 'Emil, Bern'];

test.use({ userAgent: devices['Pixel 7'].userAgent, isMobile: true, hasTouch: true });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const show = (page: Page, name: string) => button(page, `Show ${name}'s moves`).tap();

async function begin(page: Page): Promise<void> {
  await page.goto('/');
  await button(page, 'Start tutorial').tap();
  await button(page, 'Skip tutorial').tap();
  await expect(button(page, 'End turn')).toBeVisible();
}

async function borrow(page: Page, borrower: string, label: string): Promise<void> {
  await show(page, borrower);
  await button(page, label).tap();
  await button(page, 'Confirm').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
}

async function boxOf(target: Locator) {
  const box = await target.boundingBox();
  if (box === null) throw new Error('Something is not on screen.');
  return box;
}

const layout = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('main section, main > :last-child, main > p')]
      .map((each) => {
        const { x, y, width, height } = each.getBoundingClientRect();
        return [x, y, width, height].map(Math.round).join(' ');
      })
      .join('; '),
  );

/** Everything is on screen, whole and big enough for a thumb, and the page does not scroll. */
async function expectAllInReach(page: Page): Promise<void> {
  const { over, across } = await page.evaluate(() => {
    const { scrollHeight, clientHeight, scrollWidth, clientWidth } = document.documentElement;
    return { over: scrollHeight - clientHeight, across: scrollWidth - clientWidth };
  });
  expect(over, 'scrolling down').toBeLessThanOrEqual(0);
  expect(across, 'scrolling across').toBeLessThanOrEqual(0);
  for (const name of NAMES) {
    await expect(page.getByRole('region', { name })).toBeInViewport({ ratio: 0.98 });
  }
  for (const each of await page.locator('main button:visible').all()) {
    await expect(each).toBeInViewport({ ratio: 0.98 });
    expect((await boxOf(each)).height).toBeGreaterThanOrEqual(43.9);
  }
}

async function expectNoViolations(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
      .every((animation) => animation.playState === 'finished'),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
}

for (const viewport of SIZES) {
  test.describe(`on a ${String(viewport.width)} by ${String(viewport.height)} phone`, () => {
    test.use({ viewport });

    test('the opening page has its buttons in view, over nothing else', async ({ page }) => {
      await page.goto('/');
      await expect(button(page, 'Start tutorial')).toBeInViewport({ ratio: 0.98 });
      await expect(button(page, 'Play without it')).toBeInViewport({ ratio: 0.98 });
      expect((await boxOf(button(page, 'Start tutorial'))).height).toBeGreaterThanOrEqual(43.9);
    });

    test('all four scenes and every move fit, and nothing moves through a full win', async ({
      page,
    }) => {
      await begin(page);
      await expectAllInReach(page);
      const before = await layout(page);
      const steady = async () => {
        expect(await layout(page)).toBe(before);
      };

      await button(page, 'Use Fight').tap();
      await borrow(page, 'Luz', 'Borrow Hack from Emil');
      await steady();
      await show(page, 'Kai');
      await button(page, 'Take cover').tap();
      await button(page, 'End turn').tap();
      await expectAllInReach(page);
      await steady();
      await borrow(page, 'Awa', 'Borrow Fight from Kai');
      await show(page, 'Luz');
      await button(page, 'Use Slip').tap();
      await show(page, 'Emil');
      await button(page, 'Use Hack').tap();
      await button(page, 'End turn').tap();
      await show(page, 'Awa');
      await button(page, 'Use Treat').tap();
      await borrow(page, 'Kai', 'Borrow Slip from Luz');
      await show(page, 'Luz');
      await button(page, 'Take cover').tap();
      await button(page, 'End turn').tap();
      await steady();
      await button(page, 'Sync').tap();
      await button(page, 'End turn').tap();
      await steady();
      await show(page, 'Kai');
      await button(page, 'Use Fight').tap();
      await borrow(page, 'Emil', 'Borrow Treat from Awa');
      await show(page, 'Awa');
      await button(page, 'Take cover').tap();
      await steady();
      await button(page, 'End turn').tap();
      await show(page, 'Emil');
      await button(page, 'Use Hack').tap();
      await expect(page.getByRole('heading', { name: 'Everyone got out' })).toBeVisible();
      await expect(button(page, 'New mission')).toBeInViewport({ ratio: 0.98 });
      await expectLinesToJoinPeople(page);
      await expectNoViolations(page);
    });

    test('a loss shows who was caught, with the buttons in reach', async ({ page }) => {
      await begin(page);
      for (let turn = 1; turn <= 5; turn += 1) {
        await button(page, 'End turn').tap();
        await button(page, 'End turn anyway').tap();
      }
      await expect(page.getByRole('heading', { name: 'Kai was captured' })).toBeVisible();
      await expect(page.locator('[data-fate="captured"]')).toContainText('Kai, Taipei');
      for (const name of ['Try again', 'New mission']) {
        await expect(button(page, name)).toBeInViewport({ ratio: 0.98 });
      }
      const across = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(across, 'scrolling across').toBeLessThanOrEqual(0);
      await expectNoViolations(page);
    });

    test('a borrow is asked about beside the board, with both people and the line in sight', async ({
      page,
    }) => {
      await begin(page);
      await show(page, 'Luz');
      await button(page, 'Borrow Hack from Emil').tap();

      const panel = await boxOf(page.getByRole('dialog'));
      for (const name of NAMES) {
        const { x, y, width, height } = await boxOf(page.getByRole('region', { name }));
        const apart = panel.y >= y + height - 1 || panel.x >= x + width - 1;
        expect(apart, `the question is clear of ${name}`).toBe(true);
      }
      await expectAllInReach(page);
      // Its own ends, as browsers differ on whether its dots and thickness are part of its box.
      const line = await page.locator('main svg line[data-preview="true"]').evaluate((each) => {
        const { left, right, top } = each.getBoundingClientRect();
        return { left, right, y: top };
      });
      const person = (name: string) =>
        boxOf(page.getByRole('region', { name }).locator('svg[data-crop="body"]'));
      const [luz, emil] = [await person('Luz, Bogotá'), await person('Emil, Bern')];
      expect(Math.abs(line.left - (luz.x + luz.width / 2))).toBeLessThan(2);
      expect(Math.abs(line.right - (emil.x + emil.width / 2))).toBeLessThan(2);
      expect(line.y).toBeGreaterThan(luz.y);
      expect(line.y).toBeLessThan(luz.y + luz.height);
      await expectNoViolations(page);
    });

    test('the target fits beside everything else in the bar', async ({ page }) => {
      await page.goto('/');
      await button(page, 'Play without it').tap();
      const target = page.getByText(/^( · )?target \d$/);
      await expect(target).toBeInViewport({ ratio: 1 });
      await expectAllInReach(page);
      // Nothing in the bar runs into what is next to it, or out of the bar.
      const clash = await target.evaluate((each) => {
        const bar = each.closest('p')?.parentElement;
        if (!bar) return 'no bar';
        const boxes = [...bar.children].map((part) => part.getBoundingClientRect());
        const edge = bar.getBoundingClientRect();
        const [own, next] = [each.getBoundingClientRect(), boxes[1]];
        if (next && own.right > next.left) return 'over Focus';
        if (own.bottom > edge.bottom || own.top < edge.top) return 'outside';
        return bar.scrollWidth > bar.clientWidth ? 'too wide' : '';
      });
      expect(clash).toBe('');
    });

    test('a second tap on End turn never ends an idle turn', async ({ page }) => {
      await begin(page);
      const { x, y, width, height } = await boxOf(button(page, 'End turn'));
      await page.touchscreen.tap(x + width / 2, y + height / 2);
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectAllInReach(page);
      await page.touchscreen.tap(x + width / 2, y + height / 2);

      await expect(page.getByText('Turn 1', { exact: true })).toBeVisible();
    });

    test('a second tap on Confirm never presses what was under it', async ({ page }) => {
      await begin(page);
      await show(page, 'Luz');
      await button(page, 'Borrow Hack from Emil').tap();
      const confirm = await boxOf(button(page, 'Confirm'));
      const [x, y] = [confirm.x + confirm.width / 2, confirm.y + confirm.height / 2];

      await page.touchscreen.tap(x, y);
      await expect(button(page, 'Confirm')).toHaveCount(0);
      await page.touchscreen.tap(x, y);

      await expect(page.getByText('Focus 2 of 3')).toBeAttached();
      await expect(page.getByText('Trace 15%')).toBeAttached();
    });

    test('a warning is never cut off, through to a loss', async ({ page }) => {
      await begin(page);
      const forecast = page.locator('main > p');
      for (let turn = 1; turn <= 5; turn += 1) {
        await expect(page.getByText(`Turn ${String(turn)}`, { exact: true })).toBeVisible();
        // The longest there can be: everyone named, a loss and the hunter on the way.
        const hidden = await forecast.evaluate((each) => {
          const copy = each.cloneNode(true) as HTMLElement;
          each.after(copy);
          copy.append(
            each.dataset.loses === 'true'
              ? ' Kai takes 1 damage and is captured, and Luz takes 1 damage and is captured. The hunter will go to Bogotá.'
              : '',
          );
          const over = copy.scrollHeight - copy.clientHeight;
          copy.remove();
          return over;
        });
        expect(hidden, `turn ${String(turn)}`).toBeLessThanOrEqual(0);
        await button(page, 'End turn').tap();
        await button(page, 'End turn anyway').tap();
      }
      await expect(page.getByRole('button', { name: 'New mission' })).toBeVisible();
      const across = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(across).toBeLessThanOrEqual(0);
    });

    test('every tutorial card is clear of what it explains', async ({ page }) => {
      // The light then jumps to the places it would glide to.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await button(page, 'Start tutorial').tap();

      expect(await followAll(page, (target) => target.tap())).toEqual([]);

      await expect(page.getByText('Turn 6', { exact: true })).toBeVisible();
      await expectAllInReach(page);
    });

    test('every tutorial card is shown to someone who double-taps', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await button(page, 'Start tutorial').tap();

      expect(await doublePressAll(page, (x, y) => page.touchscreen.tap(x, y))).toBe(CARDS);
    });

    test('every explanation can be read in full', async ({ page }) => {
      const tip = page.locator('main [class*="tip"]');
      const expectReadable = async (words: string) => {
        await expect(tip).toContainText(words);
        const box = await boxOf(tip);
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        const onTop = await tip.evaluate((each) => {
          const { x, y, width, height } = each.getBoundingClientRect();
          return each.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        });
        expect(onTop, 'nothing covers it').toBe(true);
      };
      await page.goto('/');
      await button(page, 'Start tutorial').tap();
      await button(page, 'Skip tutorial').tap();
      await button(page, 'Take cover').tap();
      await button(page, 'Take cover').tap({ force: true });
      await expectReadable('Kai is already in cover.');
    });

    test('names, hearts, skills and badges stay clear of each other', async ({ page }) => {
      await begin(page);
      for (const name of NAMES) {
        const region = page.getByRole('region', { name });
        const [heading, hearts] = [
          await boxOf(region.getByRole('heading')),
          await boxOf(region.locator('[class*="hearts"]')),
        ];
        expect(heading.x + heading.width, `${name}: hearts`).toBeLessThanOrEqual(hearts.x);
        const [steps, badge] = [
          await boxOf(region.locator('[class*="steps"]')),
          await boxOf(region.locator('[class*="badge"]')),
        ];
        expect(steps.x + steps.width, `${name}: badge`).toBeLessThanOrEqual(badge.x);
      }
    });

    test('has no violations', async ({ page }) => {
      await begin(page);
      await expectNoViolations(page);
      // Playwright takes a button that explains itself for one that cannot be pressed.
      await button(page, 'Undo').tap({ force: true });
      const tip = page.locator('main [class*="tip"]');
      await expect(tip).toHaveText('Nothing to undo.');
      await expect(tip).toBeInViewport({ ratio: 1 });
      await expectNoViolations(page);
      // A touch has no way to point away, so a tap anywhere else puts the reason away.
      await show(page, 'Awa');
      await expect(tip).toHaveCount(0);
    });
  });
}

test.describe('on a tablet that is turned', () => {
  const [flat, upright] = [
    { width: 1180, height: 820 },
    { width: 820, height: 1180 },
  ];
  test.use({ viewport: flat });

  const ending = (page: Page) =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
          .length,
    );

  test('the last hit is not played again', async ({ page }) => {
    await begin(page);
    await button(page, 'Use Hack').or(button(page, 'Use Fight')).first().tap();
    await button(page, 'End turn').tap();
    await expect.poll(() => ending(page)).toBe(0);

    for (const size of [upright, flat]) {
      await page.setViewportSize(size);
      await expect(page.locator('main')).toHaveAttribute(
        'data-layout',
        size === upright ? 'portrait' : 'wide',
      );
      expect(await ending(page)).toBe(0);
    }
  });

  test('a borrow keeps its borrower, and Cancel gives the focus back', async ({ page }) => {
    await begin(page);
    await button(page, 'Borrow Hack from Emil').tap();
    await page.setViewportSize(upright);

    await expect(button(page, "Show Luz's moves")).toHaveAttribute('aria-pressed', 'true');
    await button(page, 'Cancel').tap();
    await expect(button(page, 'Borrow Hack from Emil')).toBeFocused();
  });

  test('the keyboard focus shows on the selected scene', async ({ page }) => {
    await page.setViewportSize(upright);
    await begin(page);
    const kai = button(page, "Show Kai's moves");
    const outline = () => kai.evaluate((each) => getComputedStyle(each).outlineColor);
    const before = await outline();
    for (let presses = 0; presses < 20; presses += 1) {
      if (await kai.evaluate((each) => each === document.activeElement)) break;
      await pressTab(page);
    }

    await expect(kai).toBeFocused();
    expect(await outline()).not.toBe(before);
  });
});

test('the bar keeps its height in a wide font', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await begin(page);
  await page.evaluate(() => {
    document.body.style.fontFamily = "Verdana, 'DejaVu Sans'";
  });

  const over = await page.evaluate(() => {
    const { scrollHeight, clientHeight } = document.documentElement;
    return scrollHeight - clientHeight;
  });
  expect(over).toBeLessThanOrEqual(0);
});

test('a suggested move is still lit after tapping the scene it is in', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.clock.install();
  await begin(page);
  await page.clock.runFor(21_000);

  // On turn 1 it is somebody's move, so a scene stands out.
  const tile = page.locator('[data-nudge]');
  await expect(tile).toHaveCount(1);
  await tile.getByRole('button', { name: /^Show / }).tap();
  await expect(page.locator('[data-mark="suggested"]')).toBeVisible();
  await expectAllInReach(page);
});

for (const { width, height } of SIZES) {
  test(`every choice is in reach after a refresh on a ${String(width)} by ${String(height)} phone`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await begin(page);
    await page.reload();
    for (const name of ['Continue from turn 1', 'Start tutorial', 'New mission']) {
      await expect(button(page, name)).toBeInViewport({ ratio: 0.98 });
    }
    await expectNoViolations(page);
    await button(page, 'Continue from turn 1').tap();
    await expect(button(page, 'End turn')).toBeVisible();
  });
}
