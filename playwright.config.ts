import {defineConfig} from '@playwright/test';

const url = 'http://localhost:3100/architecture-atlas/';

/** Runs against the finished build, served the way GitHub Pages serves it. */
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? '100%' : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    // Your own Chrome locally, so there is nothing to download; Playwright's Chromium in CI.
    channel: process.env.CI ? undefined : 'chrome',
  },
  webServer: {command: 'node scripts/serve.mts', url, reuseExistingServer: !process.env.CI},
});
