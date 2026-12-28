import { defineConfig, devices } from '@playwright/test';

/** Its own port, so a dev server on Vite's default one is never reused. */
const PORT = 4317;
const BASE_URL = `http://localhost:${String(PORT)}`;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: process.env.CI !== undefined,
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: BASE_URL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      // Playwright cannot make Firefox act as a phone.
      testIgnore: /(phone|large-text)\.spec\.ts/,
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Always the production build, built fresh so a stale dist/ is never what gets tested.
  webServer: {
    command: `pnpm build && pnpm exec vite preview --port ${String(PORT)} --strictPort`,
    url: BASE_URL,
    env: { SITE_URL: 'https://first-contact.example' },
    reuseExistingServer: false,
  },
});
