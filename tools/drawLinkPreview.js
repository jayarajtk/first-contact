import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

/** Draws `public/link-preview.png` again, after a change to the art, the names or the title. */
const server = await createServer({
  // Its own, so that a dev server already running keeps what it has prepared.
  cacheDir: 'node_modules/.vite-link-preview',
  server: { port: 4318, strictPort: true },
});
const browser = await chromium.launch();
try {
  await server.listen();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('http://localhost:4318/tools/link-preview.html');
  await page.locator('main svg').first().waitFor();
  await page.screenshot({
    path: fileURLToPath(new URL('../public/link-preview.png', import.meta.url)),
  });
} finally {
  await browser.close();
  await server.close();
}
