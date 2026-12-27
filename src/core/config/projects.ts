/**
 * Browser and device "projects". Each project runs the same tests in a
 * different browser or on a different emulated device.
 *
 * Tags control where a test runs:
 *   @mobile   → only on phones and tablets
 *   @desktop  → only on desktop browsers
 *   (no tag)  → everywhere
 * API and database tests (*.api.spec.ts, *.db.spec.ts) run once, in the "api" project, with no browser.
 */
import { devices, type Project } from '@playwright/test';

const AUTH_SETUP = /.*\.setup\.ts/;
const AUTH_TEARDOWN = /.*\.teardown\.ts/;
const API_TESTS = /.*\.(api|db)\.spec\.ts/;
// Agents' temporary probe tests (tests/.scratch/). They only run when PROBES=1 is set,
// so a probe left behind by an interrupted agent never runs in a normal run or in CI.
const SCRATCH = process.env.PROBES ? [] : [/[\\/]\.scratch[\\/]/];

const desktop = (name: string, device: keyof typeof devices): Project => ({
  name,
  use: { ...devices[device] },
  grepInvert: /@mobile/,
  testIgnore: [API_TESTS, AUTH_SETUP, AUTH_TEARDOWN, ...SCRATCH],
  dependencies: ['setup'],
});

const mobile = (name: string, device: keyof typeof devices): Project => ({
  name,
  use: { ...devices[device] },
  grepInvert: /@desktop/,
  testIgnore: [API_TESTS, AUTH_SETUP, AUTH_TEARDOWN, ...SCRATCH],
  dependencies: ['setup'],
});

/**
 * Real, branded browsers installed on the machine (not Playwright's bundled builds).
 * Many companies standardize on Edge or Chrome, so it is worth checking them.
 * Turn on with BRANDED_BROWSERS=true. Install with: npx playwright install msedge chrome
 */
export const brandedProjects: Project[] = [
  { ...desktop('edge', 'Desktop Edge'), use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  { ...desktop('chrome-stable', 'Desktop Chrome'), use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
];

export const projects: Project[] = [
  // Runs first: logs in once and saves the session for other tests to reuse.
  // "teardown" runs after everything else, for example to delete a throwaway test account.
  { name: 'setup', testMatch: AUTH_SETUP, teardown: 'teardown' },
  { name: 'teardown', testMatch: AUTH_TEARDOWN },

  // Desktop browsers
  desktop('desktop-chrome', 'Desktop Chrome'),
  desktop('desktop-firefox', 'Desktop Firefox'),
  desktop('desktop-safari', 'Desktop Safari'),

  // Mobile emulation (screen size, touch, user agent, pixel density).
  // "mobile-safari" uses Playwright's WebKit engine, which is close to,
  // but not the same as, Safari on a real iPhone. See docs/mobile-testing.md.
  mobile('mobile-chrome', 'Pixel 7'),
  mobile('mobile-safari', 'iPhone 15'),
  mobile('tablet', 'iPad Pro 11'),

  // API and database tests: no browser needed.
  { name: 'api', testMatch: API_TESTS, testIgnore: SCRATCH },
];
