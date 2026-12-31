import { defineConfig, devices } from '@playwright/test';

/**
 * Tests run against the finished build on this computer, or against a published website with NYG_SITE=https://...
 * NYG_YEAR=2028 builds and tests that year, also when it is not published yet.
 */
const site = process.env.NYG_SITE || 'http://127.0.0.1:5271/NewYear-Game/';
const onServer = Boolean(process.env.CI);
/** At home the Chrome that is already installed is used. GitHub also has the engines of Safari and Firefox. */
const graphics = process.platform === 'win32' ? ['--use-angle=d3d11'] : [];
const chrome = onServer ? {} : { channel: 'chrome', launchOptions: { args: [...graphics, '--mute-audio'] } };

export default defineConfig({
  testDir: 'testing/e2e',
  outputDir: 'test-results',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: onServer ? 2 : 1,
  retries: onServer ? 1 : 0,
  reporter: onServer ? [['list'], ['github'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL: site, actionTimeout: 25_000, navigationTimeout: 40_000, trace: 'retain-on-failure' },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], ...chrome } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...chrome } },
    ...(onServer
      ? [
          { name: 'iphone', use: { ...devices['iPhone 14'] } },
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        ]
      : []),
  ],
  webServer: site.startsWith('https')
    ? undefined
    : { command: 'npm run build && npm run preview -- --host 127.0.0.1', url: site, reuseExistingServer: true, timeout: 90_000 },
});
