import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  retries: 0,
  timeout: 45_000,
  use: { baseURL: 'http://localhost:3100', browserName: 'chromium', channel: 'chromium', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build && npm run start -- --port 3100',
    url: 'http://localhost:3100/sign-in',
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
