import { screenReaderConfig } from '@guidepup/playwright';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  ...screenReaderConfig,
  timeout: 120_000,
  testMatch: '**/nvda.ts',
  projects: [
    { name: 'chrome', use: { browserName: 'chromium', channel: 'chrome' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
});
