import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests. `npm run test:e2e` runs smoke + layout; `npm run test:visual` runs the
 * screenshot comparisons. Baselines are per machine: the first visual run records them.
 * Set PW_SWIFTSHADER=1 to force software WebGL (e.g. on a server without a GPU).
 */
const swiftshader = process.env.PW_SWIFTSHADER ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];

export default defineConfig({
  testDir: 'tests',
  timeout: 120_000,
  workers: 1, // WebGL-heavy: one page at a time
  reporter: 'list',
  updateSnapshots: 'missing',
  expect: { timeout: 60_000, toHaveScreenshot: { maxDiffPixelRatio: 0.02, threshold: 0.25, animations: 'disabled' } },
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: swiftshader },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
