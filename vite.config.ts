import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths so the built site works from any folder.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  // Unit tests only; the browser tests in tests/ run under Playwright.
  test: { include: ['src/**/*.test.ts'] },
});
