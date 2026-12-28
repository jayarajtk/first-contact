import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page } from '@playwright/test';

type Rule = { source: string; headers: { key: string; value: string }[] };
const { hosting } = JSON.parse(readFileSync('firebase.json', 'utf8')) as {
  hosting: { headers: Rule[] };
};
const EVERYWHERE = Object.fromEntries(
  (hosting.headers.find(({ source }) => source === '**')?.headers ?? []).map(({ key, value }) => [
    key.toLowerCase(),
    value,
  ]),
);

/** Sends the headers that the published game will have. */
async function asHosted(page: Page): Promise<void> {
  await page.route('**/*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), ...EVERYWHERE } });
  });
}

test('the game runs under the headers it is published with', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await asHosted(page);

  await page.goto('/');
  await page.getByRole('button', { name: 'Play without it' }).click();

  await expect(page.getByRole('heading', { name: 'Awa, Dakar' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('no other site can put the game in a frame', async ({ page, baseURL }) => {
  const otherSite = createServer((_, response) => {
    response.setHeader('Content-Type', 'text/html');
    response.end(`<!doctype html><iframe src="${baseURL ?? ''}/"></iframe>`);
  });
  await new Promise<void>((ready) => otherSite.listen(0, 'localhost', ready));
  const { port } = otherSite.address() as AddressInfo;
  const otherAddress = `http://localhost:${String(port)}/`;

  // A frame that is refused never gets as far as asking for the game's script.
  let scripts = 0;
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts += 1;
  });

  try {
    // Without the headers it works, so it is they that stop it.
    await page.goto(otherAddress);
    expect(scripts).toBe(1);

    await asHosted(page);
    await page.goto(otherAddress);
    expect(scripts).toBe(1);
  } finally {
    otherSite.close();
  }
});
