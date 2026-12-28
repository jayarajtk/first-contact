import { expect, test, type Locator, type Page } from '@playwright/test';

export const CARDS = 28;

export const card = (page: Page): Locator => page.getByRole('group', { name: 'Tutorial' });

type Box = { x: number; y: number; width: number; height: number };
const apart = (a: Box, b: Box): boolean =>
  a.x + a.width <= b.x + 1 ||
  b.x + b.width <= a.x + 1 ||
  a.y + a.height <= b.y + 1 ||
  b.y + b.height <= a.y + 1;

/** Waits until the light and the card have arrived. */
async function settle(page: Page): Promise<void> {
  // Twice round, as the light follows the page one frame later.
  await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    for (let round = 0; round < 2; round += 1) {
      await frame();
      await frame();
      await Promise.all(
        document
          .getAnimations()
          .filter((each) => each.effect?.getComputedTiming().iterations !== Infinity)
          .map((each) => each.finished.catch(() => undefined)),
      );
    }
  });
}

/**
 * What is wrong with how the present card looks: anything off the window, a card over what it
 * explains, a ring in the wrong place, or a lit thing that is still in the dark.
 */
async function faultsOf(page: Page): Promise<string[]> {
  const { boxes, slid, astray, lost, width, height, scrolls } = await page.evaluate(() => {
    const boxOf = (each: Element) => {
      const { x, y, width, height } = each.getBoundingClientRect();
      return { x, y, width, height };
    };
    const coach = document.querySelector('[role="group"][aria-label="Tutorial"]');
    if (coach === null) throw new Error('There is no card.');
    const target = document.querySelector(
      ':is([data-guide="target"], [data-pointed="true"]) button:not([inert] *)',
    );
    const rings = [...document.querySelectorAll('main [class*="ring"]')].map(boxOf);
    const pins = [...document.querySelectorAll('main [class*="pin"]')].map(boxOf);
    const at = target?.getBoundingClientRect();
    const top = at && document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2);
    const lost = at !== undefined && target?.contains(top ?? null) !== true;
    // Each ring goes round something that is lit, and nothing dark lies over it.
    const named = [...document.querySelectorAll('[data-light]')].map(boxOf);
    const astray = rings.some(({ x, y, width, height }) => {
      const near = (a: number, b: number) => Math.abs(a - b) <= 2;
      const found = named.some(
        (each) =>
          near(each.x - 4, x) &&
          near(each.y - 4, y) &&
          near(each.width + 8, width) &&
          near(each.height + 8, height),
      );
      const dark = document.querySelector('main [class*="dark"]');
      return !found || document.elementFromPoint(x + width / 2, y + height / 2) === dark;
    });
    // Bringing something into view must scroll the window, never a picture inside its frame.
    const slid = [...document.querySelectorAll('main section *')].some(
      (each) => each.scrollLeft !== 0 || (each.scrollTop !== 0 && each.tagName !== 'P'),
    );
    return {
      slid,
      astray,
      boxes: { coach: boxOf(coach), target: target && boxOf(target), rings, pins },
      lost,
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
      scrolls: coach.scrollHeight - coach.clientHeight,
    };
  });
  const { coach, target, rings, pins } = boxes;
  const inside = ({ x, y, width: across, height: down }: Box) =>
    x >= -5 && y >= -5 && x + across <= width + 5 && y + down <= height + 5;
  const count = await card(page).getByRole('listitem').count();
  return [
    !inside(coach) && 'the card is off the window',
    scrolls > 0 && 'the card is cut off',
    astray && 'a ring is round the wrong thing, or in the dark',
    slid && 'a picture has slid in its frame',
    lost && 'the button cannot be pressed',
    target !== null && !inside(target) && 'the button is off the window',
    target !== null && !apart(coach, target) && 'the card is over the button',
    pins.some(({ x, y }) => x < 0 || y < 0) && 'a number is cut off',
    rings.length !== count && `${String(rings.length)} of ${String(count)} things are ringed`,
    ...rings.flatMap((ring, order) => [
      !inside(ring) && `number ${String(order + 1)} is off the window`,
      !apart(coach, ring) && `the card is over number ${String(order + 1)}`,
    ]),
  ].filter((fault) => typeof fault === 'string');
}

/** Follows the whole tutorial, pressing only what is lit, and lists everything that looked wrong. */
export async function followAll(page: Page, press: (target: Locator) => Promise<void>) {
  // Every card is given time to arrive, so this takes most of a minute.
  test.slow();
  const faults: string[] = [];
  const next = card(page).getByRole('button', { name: /^(Next|Finish tutorial)$/ });
  const scene = page.locator('main section[data-pointed="true"] button[aria-pressed]');
  const target = page.locator('main [data-guide="target"] button');
  const words = () =>
    page.evaluate(() => document.querySelector('[aria-label="Tutorial"]')?.textContent);
  /** Presses until the card changes, as a second press in the same place is ignored at first. */
  const go = async (each: Locator) => {
    const before = await words();
    await expect(async () => {
      await press(each);
      expect(await words()).not.toBe(before);
    }).toPass();
  };
  const check = async () => {
    await settle(page);
    const label = await card(page).locator('p').first().textContent();
    const title = await card(page).locator('p').nth(1).textContent();
    for (const fault of await faultsOf(page)) faults.push(`${label ?? ''} ${title ?? ''} ${fault}`);
  };
  for (let at = 1; at <= CARDS; at += 1) {
    await expect(card(page)).toContainText(`card ${String(at)} of ${String(CARDS)}`);
    await check();
    if ((await next.count()) === 1) {
      await go(next);
      continue;
    }
    if ((await scene.count()) === 1) {
      await go(scene);
      await check();
    }
    await go(target);
    const confirm = page.getByRole('button', { name: 'Confirm', exact: true });
    if ((await confirm.count()) === 1) {
      await check();
      await go(confirm);
    }
  }
  await expect(card(page)).toHaveCount(0);
  return faults;
}

/** Follows the tutorial with every press doubled, as by an unsteady or impatient hand. */
export async function doublePressAll(page: Page, pressAt: (x: number, y: number) => Promise<void>) {
  test.slow();
  const button = page.locator(
    [
      '[aria-label="Tutorial"] button:text-matches("^(Next|Finish tutorial)$")',
      'main section[data-pointed="true"] button:not([inert] *)',
      'main [data-guide="target"] button:not([inert] *)',
    ].join(', '),
  );
  const label = card(page).locator('p').first();
  const seen: string[] = [];
  // Three presses a card at most: the scene, the borrow and Confirm.
  for (let presses = 0; presses < CARDS * 3; presses += 1) {
    await settle(page);
    const now = (await label.textContent()) ?? '';
    if (seen.at(-1) !== now) seen.push(now);
    if (now.includes(`card ${String(CARDS)} of`)) break;
    const before = await card(page).textContent();
    const box = await button.first().boundingBox();
    if (box === null) throw new Error(`Nothing to press on ${now}`);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await expect(async () => {
      await pressAt(x, y);
      await page.waitForFunction(
        () =>
          new Promise((done) =>
            setTimeout(() => {
              done(true);
            }, 120),
          ),
      );
      await pressAt(x, y);
      expect(await card(page).textContent({ timeout: 500 })).not.toBe(before);
    }).toPass({ timeout: 5000 });
  }
  return seen.length;
}
