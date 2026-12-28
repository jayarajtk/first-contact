import { AxeBuilder } from '@axe-core/playwright';
import { expect, test as base, type Locator, type Page } from '@playwright/test';
import { expectLinesToJoinPeople } from './ending';
import { pressTab } from './keyboard';
import { card, CARDS, doublePressAll, followAll } from './tutorial';

/** Every test also fails on a script error, a console complaint or a blocked resource. */
const test = base.extend<{ cleanConsole: undefined }>({
  cleanConsole: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') {
          problems.push(message.text());
        }
      });
      page.on('pageerror', (error) => {
        problems.push(error.message);
      });
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          console.error(`CSP blocked ${event.blockedURI} by ${event.violatedDirective}`);
        });
      });
      await use(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

/** Every test starts on the briefing. */
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'First Contact' })).toBeFocused();
});

test('the production build carries its Content Security Policy', async ({ page }) => {
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    'content',
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; " +
      "base-uri 'none'; form-action 'none'",
  );
});

test('has an icon that the server and the policy allow', async ({ page }) => {
  const href = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(href).toBe('/favicon.svg');
  // Drawn as an image, so the test fails if the policy blocks it or the file is broken.
  const width = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image.naturalWidth;
  }, '/favicon.svg');
  expect(width).toBeGreaterThan(0);
});

function button(scope: Page | Locator, name: string): Locator {
  return scope.getByRole('button', { name, exact: true });
}

function scene(page: Page, name: string): Locator {
  return page.getByRole('region', { name });
}

/** The most Tab presses it should take to get anywhere on this one screen. */
const MAX_TABS = 40;

/** Moves focus as a keyboard player does: by pressing Tab until the target has it. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  const focused = target.and(page.locator(':focus'));
  for (let presses = 0; presses < MAX_TABS; presses += 1) {
    if ((await focused.count()) === 1) return;
    await pressTab(page);
  }
  await expect(target, 'not reachable with the Tab key').toBeFocused();
}

async function press(page: Page, target: Locator): Promise<void> {
  await tabTo(page, target);
  await page.keyboard.press('Enter');
}

/** Skipping the tutorial leaves First Contact on the board. Any other game is shuffled. */
async function begin(page: Page): Promise<void> {
  await press(page, button(page, 'Start tutorial'));
  await press(page, button(page, 'Skip tutorial'));
  await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeFocused();
}

/** Two scenes can offer the same borrow, so it is asked for by scene. */
async function borrow(page: Page, borrower: string, label: string): Promise<void> {
  await press(page, button(scene(page, borrower), label));
  const preview = page.getByRole('dialog');
  await expect(preview).toBeFocused();
  await press(page, button(preview, 'Confirm'));
  await expect(preview).toBeHidden();
}

async function endTurn(page: Page, nextTurn: number): Promise<void> {
  await press(page, button(page, 'End turn'));
  await expect(
    page.getByText(new RegExp(`^Turn ${String(nextTurn)}( · target \\d)?$`)),
  ).toBeVisible();
}

/** The six turns of the worked example in the design, up to and including `lastTurn`. */
async function playWorkedExample(page: Page, lastTurn = 6): Promise<void> {
  const cover = (name: string) => press(page, button(scene(page, name), 'Take cover'));
  const turns = [
    async () => {
      await press(page, button(page, 'Use Fight'));
      await borrow(page, 'Luz, Bogotá', 'Borrow Hack from Emil');
      await cover('Kai, Taipei');
    },
    async () => {
      await borrow(page, 'Awa, Dakar', 'Borrow Fight from Kai');
      await press(page, button(scene(page, 'Luz, Bogotá'), 'Use Slip'));
      await press(page, button(scene(page, 'Emil, Bern'), 'Use Hack'));
    },
    async () => {
      await press(page, button(page, 'Use Treat'));
      await borrow(page, 'Kai, Taipei', 'Borrow Slip from Luz');
      await cover('Luz, Bogotá');
    },
    async () => {
      await press(page, button(page, 'Sync'));
    },
    async () => {
      await press(page, button(page, 'Use Fight'));
      await borrow(page, 'Emil, Bern', 'Borrow Treat from Awa');
      await cover('Awa, Dakar');
    },
    async () => {
      await press(page, button(page, 'Use Hack'));
    },
  ];
  for (const [index, playTurn] of turns.slice(0, lastTurn).entries()) {
    await playTurn();
    // The winning move ends the mission, so the sixth turn is never ended.
    if (index < 5) await endTurn(page, index + 2);
  }
}

async function waitThroughTurns(page: Page, lastTurn: number): Promise<void> {
  for (let turn = 1; turn <= lastTurn; turn += 1) {
    await press(page, button(page, 'End turn'));
    await expect(page.getByRole('dialog', { name: 'End turn without acting?' })).toBeFocused();
    await press(page, button(page, 'End turn anyway'));
    if (turn < 5) {
      await expect(page.getByText(`Turn ${String(turn + 1)}`, { exact: true })).toBeVisible();
    }
  }
}

async function loseByWaiting(page: Page): Promise<void> {
  await waitThroughTurns(page, 5);
}

/** Contrast read halfway through a fade or a drawing line would be of no use. */
async function animationsFinished(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      // The scenes never stop moving, so only what comes to an end is waited for.
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
      .every((animation) => animation.playState === 'finished'),
  );
}

async function expectNoViolations(page: Page): Promise<void> {
  await animationsFinished(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
}

test.describe('keyboard only', () => {
  test.beforeEach(({ page }) => begin(page));

  test('wins the worked example', async ({ page }) => {
    await playWorkedExample(page);

    await expect(page.getByRole('heading', { name: 'Everyone got out' })).toBeFocused();

    await press(page, button(page, 'New mission'));
    await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeFocused();
    await expect(page.getByText(/^Turn 1 · target [678]$/)).toBeVisible();
  });

  test('loses by ending five turns without acting', async ({ page }) => {
    await loseByWaiting(page);

    await expect(page.getByRole('heading', { name: 'Kai was captured' })).toBeFocused();
  });
});

test('a win on target gives three stars, which a replay does not give twice', async ({ page }) => {
  // With nothing random, the first mission is always the one the search falls back on.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  await press(page, button(page, 'Play without it'));
  await expect(page.getByText(/^Turn 1 · target \d$/)).toBeVisible();

  await playWorkedExample(page);

  await expect(page.getByText('6 turns, target 6')).toBeVisible();
  await expect(page.getByText('You met the target.')).toBeVisible();
  await expect(page.getByText('Total stars: 3 (3 new)')).toBeVisible();
  await expectNoViolations(page);

  await press(page, button(page, 'Play it again'));
  await expect(page.getByText('Turn 1 · target 6')).toBeVisible();
  await playWorkedExample(page);
  await expect(page.getByText('Total stars: 3', { exact: true })).toBeVisible();

  // The stars outlast the page.
  await page.reload();
  await press(page, button(page, 'Play without it'));
  await playWorkedExample(page);
  await expect(page.getByText('Total stars: 6 (3 new)')).toBeVisible();
});

test('a new mission has a new story, and playing it again keeps it', async ({ page }) => {
  const crises = async () => {
    const summaries = page.locator('main section h2 + div > p');
    await expect(summaries).toHaveCount(4);
    return summaries.allTextContents();
  };
  await begin(page);
  const first = await crises();
  await loseByWaiting(page);
  await press(page, button(page, 'Try again'));
  expect(await crises()).toEqual(first);

  await loseByWaiting(page);
  await press(page, button(page, 'New mission'));
  const second = await crises();
  for (const [index, crisis] of second.entries()) expect(crisis).not.toBe(first[index]);
});

test.describe('the briefing', () => {
  test('has no violations and offers the tutorial first', async ({ page }) => {
    await expect(page.getByRole('button')).toHaveText(['Start tutorial', 'Play without it']);
    await expect(page.getByText(/You lose if/)).toBeVisible();

    await expectNoViolations(page);
  });

  test('leads to a shuffled mission without the tutorial, and to others after it', async ({
    page,
  }) => {
    const board = () => page.locator('section ol').allInnerTexts();
    await press(page, button(page, 'Play without it'));
    await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeFocused();
    const first = await board();
    expect(first).toHaveLength(4);

    await page.reload();
    await press(page, button(page, 'New mission'));
    await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeFocused();
    expect(await board()).not.toEqual(first);
  });

  test('is skipped for the next mission', async ({ page }) => {
    await begin(page);
    await loseByWaiting(page);

    await press(page, button(page, 'Try again'));

    await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeFocused();
    await expect(button(page, 'Start tutorial')).toHaveCount(0);
    await expect(page.getByRole('group', { name: 'Tutorial' })).toHaveCount(0);
  });
});

test.describe('the tutorial', () => {
  test.beforeEach(async ({ page }) => {
    await press(page, button(page, 'Start tutorial'));
    await expect(card(page)).toBeFocused();
  });

  test('hands over a mission that can be won, by keyboard only', async ({ page }) => {
    await followAll(page, (target) => press(page, target));

    await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeFocused();
    await expect(page.getByText('Turn 6', { exact: true })).toBeVisible();
    await borrow(page, 'Emil, Bern', 'Borrow Treat from Awa');
    await press(page, button(scene(page, 'Awa, Dakar'), 'Take cover'));
    await endTurn(page, 7);
    await press(page, button(page, 'Use Hack'));
    await expect(page.getByRole('heading', { name: 'Everyone got out' })).toBeFocused();
  });

  test('has no violations on a card, a button or a preview', async ({ page }) => {
    await expectNoViolations(page);
    await press(page, button(page, 'Next'));
    await expectNoViolations(page);
    await press(page, button(page, 'Use Fight'));
    await press(page, button(page, 'Next'));
    await press(page, button(page, 'Borrow Hack from Emil'));
    await expect(page.getByRole('dialog')).toBeFocused();
    await expectNoViolations(page);
  });

  test('lets nothing in the dark be pressed', async ({ page }) => {
    for (const name of ['End turn', 'Go quiet', 'How to play']) {
      const target = page.getByRole('button', { name: new RegExp(`^${name}`) });
      const box = await target.boundingBox();
      if (box === null) throw new Error(`${name} is not on screen.`);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Turn 1', { exact: true })).toBeVisible();
    await expect(card(page)).toContainText('card 1 of');
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`shows every card to someone who double-clicks, with motion ${reducedMotion}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      expect(await doublePressAll(page, (x, y) => page.mouse.click(x, y))).toBe(CARDS);
    });
  }

  test('keeps the button in view when the window changes size', async ({ page }) => {
    for (const name of ['Next', 'Use Fight', 'Next', 'Borrow Hack from Emil', 'Confirm', 'Next']) {
      await press(page, button(page, name));
    }
    await press(page, page.locator('[data-guide="target"] button'));
    await expect(card(page)).toContainText('Press End turn');

    await page.setViewportSize({ width: 640, height: 400 });

    await expect(button(page, 'End turn')).toBeInViewport({ ratio: 0.98 });
  });

  test('jumps rather than glides when motion is reduced', async ({ page }) => {
    const gliding = () =>
      page
        .locator('main [class*="dark"]')
        .evaluate((each) => getComputedStyle(each).transitionDuration);
    expect(await gliding()).toBe('0.3s');

    await page.emulateMedia({ reducedMotion: 'reduce' });

    expect(await gliding()).toBe('0s');
  });

  for (const { width, height } of [
    { width: 1600, height: 900 },
    { width: 1280, height: 800 },
    { width: 1024, height: 768 },
  ]) {
    test(`is clear of what it explains, and moves nothing, at ${String(width)} by ${String(height)}`, async ({
      page,
    }) => {
      // The light then jumps to the places it would glide to.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height });
      const layouts = await recordLayouts(page);

      expect(await followAll(page, (target) => target.click())).toEqual([]);

      expect(await layouts.evaluate((seen) => [...seen])).toHaveLength(1);
    });
  }

  // 200% zoom, where the board is much taller than the window, so not everything can be in view.
  test('keeps the card and its button in view at 640 by 400', async ({ page }) => {
    // The light then jumps to the places it would glide to.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 640, height: 400 });

    const faults = await followAll(page, (target) => target.click());

    expect(faults.filter((fault) => !/number|ringed/.test(fault))).toEqual([]);
  });
});

test.describe('How to play', () => {
  test.beforeEach(({ page }) => begin(page));

  test('opens over the board, has no violations and gives the focus back', async ({ page }) => {
    await press(page, button(page, 'How to play'));
    const help = page.getByRole('dialog', { name: 'How to play' });
    await expect(help.getByRole('heading', { name: 'How to play' })).toBeFocused();
    await expectNoViolations(page);

    await page.keyboard.press('Escape');

    await expect(help).toBeHidden();
    await expect(button(page, 'How to play')).toBeFocused();
  });

  test('fits at 200% zoom, with Close always in reach', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await press(page, button(page, 'How to play'));
    const help = page.getByRole('dialog', { name: 'How to play' });
    await expect(help).toBeInViewport({ ratio: 0.98 });

    await help.getByText('White lines').scrollIntoViewIfNeeded();

    await expect(help.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 0.98 });
    expect(await help.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
  });
});

test('the first turn asks for at most 90 words of reading', async ({ page }) => {
  await begin(page);
  // Keyboard focus starts on Awa, which opens the caption. Only what always shows counts here.
  const caption = scene(page, 'Awa, Dakar').getByText('Trapped in a clinic by armed men');
  await expect(caption).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');

  const words = await page.evaluate(() => {
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    // Joined per element, as React writes "Awa, Dakar" in three pieces.
    const perElement = new Map<Element, string>();
    while (texts.nextNode()) {
      const { parentElement: element, textContent } = texts.currentNode;
      if (element === null || element.closest('.visually-hidden') !== null) continue;
      if (element.getClientRects().length === 0) continue;
      perElement.set(element, (perElement.get(element) ?? '') + (textContent ?? ''));
    }
    return [...perElement.values()].flatMap((text) => text.match(/\S+/g) ?? []);
  });

  // The control: the words that are meant to be there were counted.
  expect(words).toEqual(expect.arrayContaining(['Turn', 'Dakar', 'Fight', 'Cover', 'damage.']));
  expect(words.length, words.join(' ')).toBeLessThanOrEqual(90);
  test.info().annotations.push({ type: 'words', description: String(words.length) });
});

test.describe('accessibility', () => {
  test.beforeEach(({ page }) => begin(page));

  test('the opening board has no violations', async ({ page }) => {
    await expectNoViolations(page);
  });

  test('an open borrow preview, over a drawn link, has no violations', async ({ page }) => {
    await borrow(page, 'Luz, Bogotá', 'Borrow Hack from Emil');
    await press(page, button(page, 'Borrow Fight from Kai'));
    await expect(page.getByRole('dialog')).toBeFocused();

    await expectNoViolations(page);
  });

  test('a turn result beside the second hint has no violations', async ({ page }) => {
    await press(page, button(page, 'Use Fight'));
    await endTurn(page, 2);
    const guidance = page.getByRole('group', { name: 'Guidance' });
    await expect(guidance.getByText('Turn 2. Kai took 1 damage.')).toBeVisible();
    await expect(guidance.getByText(/^Lenders take double damage/)).toBeVisible();

    await expectNoViolations(page);
  });

  test('a warning that ending the turn loses has no violations', async ({ page }) => {
    await waitThroughTurns(page, 4);
    await expect(page.getByText(/Kai takes 1 damage and is captured\. That loses/)).toBeVisible();

    await expectNoViolations(page);
  });

  test('the question before an idle end of turn has no violations', async ({ page }) => {
    await press(page, button(page, 'End turn'));
    await expect(page.getByRole('dialog')).toBeFocused();

    await expectNoViolations(page);
  });

  test('a lender about to be struck has no violations', async ({ page }) => {
    await borrow(page, 'Awa, Dakar', 'Borrow Fight from Kai');
    await expect(scene(page, 'Kai, Taipei').getByText('x2', { exact: true })).toBeVisible();

    await expectNoViolations(page);
  });

  test('an open label has no violations', async ({ page }) => {
    const awa = scene(page, 'Awa, Dakar');
    await tabTo(page, button(awa, 'Take cover'));
    await expect(awa.getByText('No damage this turn')).toBeInViewport({ ratio: 1 });

    await expectNoViolations(page);
  });

  test('someone clear but hunted has no violations', async ({ page }) => {
    await playWorkedExample(page, 4);
    const luz = scene(page, 'Luz, Bogotá');
    await expect(luz.getByText('Now', { exact: true })).toBeVisible();
    await expect(luz.locator('[data-drawing="hunter"]')).toBeInViewport({ ratio: 0.9 });
    // The red frame is drawn over the scene, so it is only there in the computed style.
    const frame = await luz.evaluate((card) => getComputedStyle(card, '::after').borderTopWidth);
    expect(frame).toBe('5px');

    await expectNoViolations(page);
  });

  test('the winning summary has no violations', async ({ page }) => {
    await playWorkedExample(page);
    await expect(page.getByRole('heading', { name: 'Everyone got out' })).toBeVisible();

    await expectLinesToJoinPeople(page);
    await expectNoViolations(page);
  });

  test('the losing summary has no violations', async ({ page }) => {
    await loseByWaiting(page);
    await expect(page.getByRole('heading', { name: 'Kai was captured' })).toBeVisible();

    await expectNoViolations(page);
  });
});

/** The CSS animations on the link lines, the second set of which is the Sync flare. */
function lineAnimations(page: Page): Promise<string[]> {
  // The lines are decoration hidden from assistive technology, so they have no role to query.
  return page
    .locator('main svg line')
    .evaluateAll((lines) => lines.map((line) => getComputedStyle(line).animationName));
}

/**
 * Records where the scenes and the buttons under them are, at every change to the page. A board
 * that never moves leaves one entry.
 */
function recordLayouts(page: Page) {
  return page.evaluateHandle(() => {
    const seen = new Set<string>();
    const record = () => {
      const scenes = [...document.querySelectorAll('main section h2')];
      // The summary has one heading like these, and is meant to replace the board.
      if (scenes.length !== 4) return;
      const name = (each: Element) => each.getAttribute('aria-label') ?? each.textContent;
      const actions = [...document.querySelectorAll('main button')].filter((each) =>
        /^(Take cover|Go quiet.*|Sync.*|Undo|End turn)$/.test(name(each)),
      );
      const places = [...scenes, ...actions].map((each) => {
        const { x, y } = each.getBoundingClientRect();
        return `${name(each)} ${String(Math.round(x))},${String(Math.round(y + scrollY))}`;
      });
      seen.add([...places, `page ${String(document.documentElement.scrollHeight)}`].join('; '));
    };
    record();
    new MutationObserver(record).observe(document.body, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    return seen;
  });
}

test.describe('a steady board', () => {
  for (const { width, height, scroll } of [
    { width: 1280, height: 800, scroll: 0 },
    // A small scroll is accepted here, but no more than the first version had.
    { width: 1024, height: 768, scroll: 22 },
  ]) {
    test(`nothing moves through a full win at ${String(width)} by ${String(height)}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await begin(page);
      const layouts = await recordLayouts(page);

      await press(page, button(page, 'End turn'));
      await expect(page.getByRole('dialog')).toBeFocused();
      await press(page, button(page, 'Keep playing'));
      const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      await playWorkedExample(page);
      await expect(page.getByRole('heading', { name: 'Everyone got out' })).toBeFocused();

      expect(await layouts.evaluate((seen) => [...seen])).toHaveLength(1);
      expect(pageHeight - height).toBeLessThanOrEqual(scroll);
    });
  }
});

test.describe('motion', () => {
  test.beforeEach(({ page }) => begin(page));

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`link lines and the Sync flare with ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      // Three turns make the three links, and the fourth is Sync.
      await playWorkedExample(page, 3);
      await press(page, button(page, 'Sync'));

      const names = await lineAnimations(page);
      // Three links, each drawn once as a line and once as a flare.
      expect(names).toHaveLength(6);
      const running = await page.evaluate(() => document.getAnimations().length);
      if (reducedMotion === 'reduce') {
        expect(names.every((name) => name === 'none')).toBe(true);
        expect(running).toBe(0);
      } else {
        // The control: the flares do animate. The lines were drawn when each link was made.
        expect(names.filter((name) => name !== 'none')).toHaveLength(3);
        expect(running).toBeGreaterThan(0);
      }
    });
  }
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`a beam and a hit show with ${reducedMotion}, and go again`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await begin(page);
    // Pictures are hidden from assistive technology, so they have no role to query.
    const beam = page.locator('main line[data-skill="hack"]');

    await press(page, button(page, 'Borrow Hack from Emil'));
    await expect(beam).toHaveAttribute('data-preview', 'true');
    await press(page, button(page.getByRole('dialog'), 'Confirm'));
    await expect(beam).toHaveAttribute('data-preview', 'false');
    await press(page, button(page, 'Undo'));
    await expect(beam).toHaveCount(0);

    await press(page, button(page, 'Use Fight'));
    await endTurn(page, 2);
    const hit = scene(page, 'Kai, Taipei').getByText('-1', { exact: true });
    await expect(hit).toBeVisible();
    await animationsFinished(page);
    await expect(hit).toBeVisible();
    if (reducedMotion === 'reduce') {
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    }
    await press(page, button(page, 'Use Hack'));
    await expect(hit).toHaveCount(0);
  });
}

test('the Motion switch stops everything, and results still show', async ({ page }) => {
  const running = () => page.evaluate(() => document.getAnimations().length);
  await begin(page);
  expect(await running()).toBeGreaterThan(0);
  const loops = await page.evaluate(() =>
    document.getAnimations().map((animation) => {
      const { duration, iterations } = animation.effect?.getComputedTiming() ?? {};
      return { duration: Number(duration), endless: iterations === Infinity };
    }),
  );
  // Anything quicker could flash more than three times a second.
  for (const { duration, endless } of loops) if (endless) expect(duration).toBeGreaterThan(1000);

  await press(page, page.getByRole('switch', { name: 'Motion' }));
  expect(await running()).toBe(0);

  await press(page, button(page, 'Use Fight'));
  await endTurn(page, 2);
  expect(await running()).toBe(0);
  await expect(scene(page, 'Kai, Taipei').getByText('-1', { exact: true })).toBeVisible();

  // Back on, the scenes move again but the last strike is not played twice.
  await press(page, page.getByRole('switch', { name: 'Motion' }));
  const ending = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .length,
  );
  expect(ending).toBe(0);
  expect(await running()).toBeGreaterThan(0);
});

async function expectNothingCutOff(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'horizontal scrolling').toBe(0);

  const buttons = await page.getByRole('button').all();
  expect(buttons.length).toBeGreaterThan(0);
  for (const each of buttons) {
    await each.scrollIntoViewIfNeeded();
    // Not quite 1: a button on a fraction of a pixel measures a shade under it when whole.
    await expect(each).toBeInViewport({ ratio: 0.98 });
  }
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`a ${colorScheme} high-contrast theme keeps the pictures apart`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    await begin(page);
    await press(page, button(page, 'Use Fight'));

    /** How far each fill stands out from the page, as a WCAG contrast ratio. */
    const contrast = await page.evaluate(() => {
      const luminance = (colour: string) => {
        const [red = 0, green = 0, blue = 0] = (colour.match(/[\d.]+/g) ?? []).map((each) => {
          const part = Number(each) / 255;
          return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      const behind = luminance(getComputedStyle(document.body).backgroundColor);
      const of = (selector: string, property: 'backgroundColor' | 'borderTopColor') => {
        const element = document.querySelector(selector);
        if (element === null) throw new Error(`${selector} is missing.`);
        const own = luminance(getComputedStyle(element)[property]);
        return (Math.max(own, behind) + 0.05) / (Math.min(own, behind) + 0.05);
      };
      return {
        lit: of('[data-lit="true"]', 'backgroundColor'),
        spent: of('[data-lit="false"]', 'borderTopColor'),
      };
    });

    expect(contrast.lit).toBeGreaterThanOrEqual(3);
    expect(contrast.spent).toBeGreaterThanOrEqual(3);
  });
}

test.describe('at 200% zoom', () => {
  // 1280 by 800 pixels at 200% zoom leaves this much room.
  test.use({ viewport: { width: 640, height: 400 } });

  test('nothing is cut off on the briefing, board, panels or summary', async ({ page }) => {
    await expectNothingCutOff(page);
    await begin(page);
    await expectNothingCutOff(page);

    const awa = scene(page, 'Awa, Dakar');
    await tabTo(page, button(awa, 'Take cover'));
    await expect(awa.getByText('No damage this turn')).toBeInViewport({ ratio: 1 });
    await expectNothingCutOff(page);

    await press(page, button(page, 'End turn'));
    await expect(page.getByRole('dialog')).toBeFocused();
    await expectNothingCutOff(page);
    await press(page, button(page, 'Keep playing'));

    await press(page, button(page, 'Borrow Hack from Emil'));
    await expect(page.getByRole('dialog')).toBeFocused();
    await expectNothingCutOff(page);
    await press(page, button(page.getByRole('dialog'), 'Cancel'));

    await playWorkedExample(page);
    await expect(page.getByRole('heading', { name: 'Everyone got out' })).toBeVisible();
    await expectNothingCutOff(page);
  });

  test('nothing is cut off on a loss', async ({ page }) => {
    await begin(page);
    await loseByWaiting(page);
    await expect(page.getByRole('heading', { name: 'Kai was captured' })).toBeVisible();
    await expectNothingCutOff(page);
  });

  test('the scenes stack in one column', async ({ page }) => {
    await begin(page);
    const boxes = [];
    for (const name of ['Awa, Dakar', 'Kai, Taipei', 'Luz, Bogotá', 'Emil, Bern']) {
      const box = await scene(page, name).boundingBox();
      if (box === null) throw new Error(`${name} is not on screen.`);
      boxes.push(box);
    }

    expect(new Set(boxes.map((box) => box.x)).size).toBe(1);
    expect(new Set(boxes.map((box) => box.y)).size).toBe(4);
  });
});

test.describe('the guidance strip with enlarged text', () => {
  // A player's own text settings are not subject to the page's policy, but this style tag is.
  test.use({ bypassCSP: true });
  test.beforeEach(({ page }) => begin(page));

  /** The text spacing that WCAG 1.4.12 says a page must survive, and then some size. */
  const ENLARGED = `
    * { line-height: 1.5 !important; letter-spacing: 0.12em !important;
        word-spacing: 0.16em !important; }
    [role='group'] p { font-size: 1.75rem !important; }
  `;

  /** Whether Tab ever lands on the strip itself, going once round the screen. */
  async function stripIsATabStop(page: Page): Promise<boolean> {
    const focused = page.getByRole('group', { name: 'Guidance' }).and(page.locator(':focus'));
    for (let presses = 0; presses < MAX_TABS; presses += 1) {
      await pressTab(page);
      if ((await focused.count()) === 1) return true;
    }
    return false;
  }

  test('is not a tab stop while everything fits', async ({ page }) => {
    expect(await stripIsATabStop(page)).toBe(false);
  });

  test('can be reached and scrolled by keyboard once it overflows', async ({ page }) => {
    await page.addStyleTag({ content: ENLARGED });
    const strip = page.getByRole('group', { name: 'Guidance' });
    await expect(strip).toHaveAttribute('tabindex', '0');

    await tabTo(page, strip);
    expect(await strip.evaluate((element) => element.scrollTop)).toBe(0);
    // Playwright's WebKit scrolls nothing with the arrows, even on a bare page.
    await page.keyboard.press('PageDown');

    await expect.poll(() => strip.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  });
});

test.describe('a turn as it is played', () => {
  test.beforeEach(({ page }) => begin(page));

  test('goes through the scenes, and any press skips the rest and still counts', async ({
    page,
  }) => {
    await press(page, button(page, 'Use Fight'));
    await endTurn(page, 2);
    await expect(page.locator('[data-beat]')).toHaveCount(4);
    await expect(scene(page, 'Kai, Taipei')).toHaveAttribute('data-beat', '3');

    await press(page, button(page, 'Use Hack').first());
    await expect(page.locator('[data-beat]')).toHaveCount(0);
    await expect(page.getByText('Focus 2 of 3')).toBeAttached();
  });

  test('leaves nothing over the board once it has played', async ({ page }) => {
    await press(page, button(scene(page, 'Kai, Taipei'), 'Take cover'));
    await endTurn(page, 2);
    const banner = page.locator('[data-drawing="safe"]');
    await expect(banner).toHaveCSS('opacity', '1');
    await animationsFinished(page);
    await expect(banner).toHaveCSS('opacity', '0');
  });

  test('has no violations with End turn lit up, or with everyone unhurt', async ({ page }) => {
    for (const name of ['Awa, Dakar', 'Kai, Taipei', 'Luz, Bogotá']) {
      await press(page, button(scene(page, name), 'Take cover'));
    }
    await expect(page.locator('[data-mark="ready"]')).toHaveCount(1);
    await expectNoViolations(page);
    await endTurn(page, 2);
    await expectNoViolations(page);
  });
});

test('a player who stops is shown a move, and not while reading the rules', async ({ page }) => {
  await page.clock.install();
  await begin(page);
  const suggested = page.locator('[data-mark="suggested"]');

  await press(page, button(page, 'How to play'));
  await page.clock.runFor(60_000);
  await expect(suggested).toHaveCount(0);
  await press(page, button(page, 'Close'));

  await page.clock.runFor(21_000);
  await expect(suggested).toHaveCount(1);
  await expect(page.locator('[data-nudge="1"]')).toHaveCount(1);
  await expectNoViolations(page);
});

test('a refreshed mission can be continued where it was', async ({ page }) => {
  await begin(page);
  await press(page, button(page, 'Use Fight'));
  await endTurn(page, 2);
  await press(page, button(page, 'Use Hack').first());
  const board = page.locator('[data-board]');
  const before = await board.textContent();

  await page.reload();
  await expectNoViolations(page);
  await press(page, button(page, 'Continue from turn 2'));

  expect(await board.textContent()).toBe(before);
  await expect(button(page, 'Undo')).toHaveAttribute('aria-disabled', 'false');
});

test('a shared link has a title, a description and a picture that is there', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const content = (name: string) =>
    page.locator(`head meta:is([property="${name}"], [name="${name}"])`).getAttribute('content');

  expect(await content('og:title')).toBe(await page.title());
  expect(await content('description')).toContain('Four strangers');
  expect(await content('og:description')).toContain('Four strangers');
  expect(await content('og:url')).toBe('https://first-contact.example/');

  const image = new URL((await content('og:image')) ?? '');
  expect(image.origin).toBe('https://first-contact.example');
  const response = await request.get(image.pathname);
  expect(response.headers()['content-type']).toBe('image/png');
  const png = await response.body();
  // Every PNG says its size here.
  expect(png.readUInt32BE(16)).toBe(Number(await content('og:image:width')));
  expect(png.readUInt32BE(20)).toBe(Number(await content('og:image:height')));
});
