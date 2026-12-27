import { defineConfig, type ReporterDescription } from '@playwright/test';
import os from 'node:os';
import { env } from './src/core/config/env';
import { brandedProjects, projects } from './src/core/config/projects';

const isCI = !!process.env.CI;

const reporters: ReporterDescription[] = [
  [isCI ? 'dot' : 'list'],
  // On CI each shard writes a "blob"; the CI workflow merges them into one HTML report.
  isCI ? ['blob'] : ['html', { open: 'never', outputFolder: 'reports/html' }],
  ['./src/core/reporters/flaky-reporter.ts', { outputFolder: 'reports/flaky' }],
];

if (env.ALLURE_ENABLED) {
  reporters.push([
    'allure-playwright',
    {
      resultsDir: 'reports/allure-results',
      detail: true,
      suiteTitle: true,
      environmentInfo: {
        Environment: env.TEST_ENV,
        'Base URL': env.BASE_URL,
        'API URL': env.API_URL ?? 'not set',
        'Node.js': process.version,
        OS: `${os.platform()} ${os.release()}`,
      },
      categories: [
        { name: 'Assertion failures (possible product bugs)', messageRegex: '.*expect.*' },
        { name: 'Timeouts (slow app or bad locator)', messageRegex: '.*[Tt]imeout.*' },
        { name: 'Flaky tests', matchedStatuses: ['passed'], flaky: true },
      ],
    },
  ]);
  // Builds reports/allure-report.html after every local run (must come after allure-playwright).
  reporters.push(['./src/core/reporters/allure-single-file.ts']);
}

export default defineConfig({
  testDir: env.TEST_DIR,
  globalSetup: './src/core/config/global-setup.ts',
  outputDir: 'reports/test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  failOnFlakyTests: isCI && env.FAIL_ON_FLAKY,
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: reporters,

  // Skip anything that changes data when the environment is read-only (e.g. production).
  grepInvert: env.READ_ONLY ? /@destructive/ : undefined,

  use: {
    ignoreHTTPSErrors: env.IGNORE_HTTPS_ERRORS,
    baseURL: env.BASE_URL,
    testIdAttribute: env.TEST_ID_ATTRIBUTE,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
    // Optional settings from env/<name>.env (see src/core/config/env.ts): slow motion, language, time zone.
    launchOptions: { slowMo: env.SLOWMO },
    locale: env.LOCALE,
    timezoneId: env.TIMEZONE,
  },

  projects: env.BRANDED_BROWSERS ? [...projects, ...brandedProjects] : projects,

  // Starts your app first when WEB_SERVER_COMMAND is set (e.g. testing a local build).
  // If the app is already running, it is reused instead of started twice.
  webServer: env.WEB_SERVER_COMMAND
    ? {
        command: env.WEB_SERVER_COMMAND,
        url: env.WEB_SERVER_URL ?? env.BASE_URL,
        reuseExistingServer: !isCI,
        timeout: 120_000,
        stdout: 'pipe',
        stderr: 'pipe',
      }
    : undefined,
});
