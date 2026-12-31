import { defineConfig } from '@playwright/test';

const channel = process.env['PLAYWRIGHT_CHANNEL'];
const browserUse = channel ? { channel } : {};
const baseURL = 'http://127.0.0.1:4200';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    ...browserUse,
  },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command:
      'npm run build && python3 -m http.server 4200 --bind 127.0.0.1 --directory dist/portfolio/browser',
    url: baseURL,
    reuseExistingServer: !process.env['CI'],
    timeout: 180000,
  },
});
