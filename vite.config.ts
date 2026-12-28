import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { linkPreviewTags } from './src/app/linkPreviewTags.ts';

/**
 * The game loads its own script, stylesheet and icon, which is all that `img-src` is for.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/** Production builds only: the dev server needs inline scripts and styles to reload. */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        // Ahead of everything it is meant to govern.
        injectTo: 'head-prepend',
      },
    ],
  };
}

/** Whoever makes a preview of a shared link needs full addresses, so the build has to be told one. */
function linkPreview(): Plugin {
  let siteUrl: string | undefined;
  return {
    name: 'link-preview',
    apply: 'build',
    configResolved: ({ mode, envDir, root, logger }) => {
      siteUrl = loadEnv(mode, envDir === false ? root : envDir, 'SITE_URL').SITE_URL;
      if (siteUrl) return;
      const missing = 'SITE_URL is not set, so shared links will have no picture.';
      // What goes online has to be complete.
      if (mode === 'hosted') throw new Error(`${missing} Put it in .env: see .env.example.`);
      logger.warn(missing);
    },
    transformIndexHtml: () => linkPreviewTags(siteUrl),
  };
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy(), linkPreview()],
  // Path aliases are declared once, in tsconfig.app.json.
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/testSetup.ts'],
  },
});
