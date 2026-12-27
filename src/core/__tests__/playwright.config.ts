/**
 * Config for the framework's own self-tests (src/core/__tests__).
 * They test the helpers on tiny local pages, so no website or settings are needed.
 * Run: npm run test:framework
 */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testIgnore: ['playwright.config.ts'],
  outputDir: '../../../reports/framework-test-results',
  fullyParallel: true,
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
