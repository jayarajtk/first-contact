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
  const { boxes, slid, lost, width, height, scrolls } = await page.evaluate(() => {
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
    // Bringing something into view must scroll the window, never a picture inside its frame.
    const slid = [...document.querySelectorAll('main section *')].some(
      (each) => each.scrollLeft !== 0 || (each.scrollTop !== 0 && each.tagName !== 'P'),
    );
    return {
      slid,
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
      await press(next);
      continue;
    }
    if ((await scene.count()) === 1) {
      await press(scene);
      await check();
    }
    await press(target);
    const confirm = page.getByRole('button', { name: 'Confirm', exact: true });
    if ((await confirm.count()) === 1) {
      await check();
      await press(confirm);
    }
  }
  await expect(card(page)).toHaveCount(0);
  return faults;
}
