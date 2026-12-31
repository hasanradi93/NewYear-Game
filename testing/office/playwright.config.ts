import { defineConfig, devices } from '@playwright/test';

/** Dashboard tests. They need the local database: npm run test:office */
const onServer = Boolean(process.env.CI);

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/office',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: [['list']],
  globalSetup: './prepare.ts',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:5270/NewYear-Game/',
    ...(onServer ? {} : { channel: 'chrome' }),
    actionTimeout: 20_000,
    navigationTimeout: 40_000,
    trace: 'retain-on-failure',
  },
  webServer: { command: 'npx vite --host 127.0.0.1', cwd: '../..', url: 'http://127.0.0.1:5270/NewYear-Game/admin/', reuseExistingServer: true, timeout: 60_000 },
});
