/**
 * npm run doctor
 *
 * Checks that everything needed to run the tests is in place,
 * and says exactly what to do when something is missing.
 */
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { chromium, firefox, webkit } from '@playwright/test';
import { countTestIds, mostUsed } from './lib/test-ids';

type Status = 'ok' | 'warn' | 'fail';
const results: { status: Status; label: string; fix?: string }[] = [];
const report = (status: Status, label: string, fix?: string) => results.push({ status, label, fix });

async function main(): Promise<void> {
  // 1. Node.js version
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major > 22 || (major === 22 && minor >= 18)) report('ok', `Node.js ${process.versions.node}`);
  else
    report(
      'fail',
      `Node.js ${process.versions.node} is too old (need 22.18+)`,
      'Run ./setup.sh (Mac/Linux) or setup.ps1 (Windows), or install Node 22 from https://nodejs.org',
    );

  // 2. Dependencies installed
  if (fs.existsSync('node_modules/@playwright/test')) report('ok', 'Dependencies installed');
  else report('fail', 'Dependencies are missing', 'Run: npm install');

  // 3. Browsers
  for (const [name, type] of [
    ['Chromium', chromium],
    ['Firefox', firefox],
    ['WebKit (Safari engine)', webkit],
  ] as const) {
    const path = type.executablePath();
    if (path && fs.existsSync(path)) report('ok', `${name} browser installed`);
    else report('warn', `${name} browser not installed`, 'Run: npx playwright install --with-deps   (or ./setup.sh)');
  }

  // 4. Settings (.env + env profile)
  let env: typeof import('../src/core/config/env').env | undefined;
  try {
    ({ env } = await import('../src/core/config/env'));
    report('ok', `Settings are valid (environment: ${env.TEST_ENV})`);
  } catch (error) {
    report('fail', 'Settings have problems', (error as Error).message.trim());
  }

  if (env) {
    // 5. Test folder
    if (fs.existsSync(env.TEST_DIR)) report('ok', `Test folder found: ${env.TEST_DIR}`);
    else
      report('fail', `Test folder not found: ${env.TEST_DIR}`, `Create it, or fix TEST_DIR in env/${env.TEST_ENV}.env`);

    // 6. App reachable
    const appUrl = new URL(env.START_PATH, env.BASE_URL).href;
    await checkUrl('Website', appUrl);
    if (env.API_URL) await checkUrl('API', env.API_URL);
    else
      report(
        'warn',
        'API_URL not set: API tests will be skipped',
        `Add API_URL to env/${env.TEST_ENV}.env if your app has an API`,
      );

    // 6b. Test id attribute: does the site use the one in the settings?
    const counts = await countTestIds(appUrl);
    const best = mostUsed(counts);
    const configured = counts?.[env.TEST_ID_ATTRIBUTE] ?? 0;
    if (configured > 0) report('ok', `Test ids: ${configured} elements use ${env.TEST_ID_ATTRIBUTE}`);
    else if (best)
      report(
        'warn',
        `Test ids: the home page uses ${best.attribute} (${best.count} elements), not ${env.TEST_ID_ATTRIBUTE}`,
        `Set TEST_ID_ATTRIBUTE=${best.attribute} in env/${env.TEST_ENV}.env`,
      );
    else if (counts)
      report(
        'ok',
        `Test ids: none found in the home page's HTML (${env.TEST_ID_ATTRIBUTE} is set; ask your developers which one they use)`,
      );

    // 7. Test account (see src/core/auth/accounts.ts)
    const hasCreds = !!(env.USER_EMAIL && env.USER_PASSWORD);
    let canCreate = false;
    try {
      const { accounts } = (await import('../src/app/accounts')) as { accounts?: unknown };
      canCreate = !!accounts;
    } catch {
      // no src/app/accounts.ts
    }
    const mode = env.TEST_ACCOUNT === 'auto' ? (canCreate && !env.READ_ONLY ? 'created' : 'env') : env.TEST_ACCOUNT;
    if (mode === 'created' && canCreate && !env.READ_ONLY)
      report('ok', 'Test account: a throwaway account is created for each run (src/app/accounts.ts)');
    else if (mode === 'created')
      report(
        'fail',
        'TEST_ACCOUNT=created, but accounts cannot be created',
        env.READ_ONLY ? 'Read-only environments use USER_EMAIL / USER_PASSWORD instead' : 'Fill in src/app/accounts.ts',
      );
    else if (hasCreds) report('ok', 'Test account: USER_EMAIL from .env');
    else
      report(
        'warn',
        'No test account yet: tests that need login will be skipped',
        'Either let the framework create accounts (explore your sign-up page, or fill in src/app/accounts.ts),\nor add USER_EMAIL and USER_PASSWORD to .env',
      );

    // 8. Database (optional)
    if (env.DB_CLIENT === 'none') {
      report('ok', 'Database layer turned off (DB_CLIENT=none)');
    } else {
      try {
        const { createDbClient } = await import('../src/core/db/db-client');
        const db = await createDbClient(env);
        await db.close();
        report('ok', `Database reachable (${env.DB_CLIENT} at ${env.DB_HOST})`);
      } catch (error) {
        report(
          'fail',
          `Cannot connect to the ${env.DB_CLIENT} database`,
          `${(error as Error).message}. Check DB_* settings, or set DB_CLIENT=none.`,
        );
      }
    }
  }

  // 8b. k6, only needed for load tests (npm run load)
  const localK6 = path.join('tools', 'k6', process.platform === 'win32' ? 'k6.exe' : 'k6');
  try {
    const version = execSync(`"${fs.existsSync(localK6) ? localK6 : 'k6'}" version`, { encoding: 'utf8' }).trim();
    report('ok', `k6 for load tests: ${version.split(' (')[0]}`);
  } catch {
    report('ok', 'k6 for load tests: not installed (only needed for npm run load; install with npm run load:install)');
  }

  // 9. Git (the workflow says "review, then commit" after every page)
  try {
    execSync('git rev-parse --is-inside-work-tree', { stdio: 'ignore' });
    report('ok', 'Git repository');
  } catch {
    report('warn', 'This folder is not a Git repository yet, so you cannot commit your tests', 'Run: git init');
  }

  // Print
  const icon = { ok: '✓', warn: '!', fail: '✗' };
  console.log('\nplaywright-ai-starter doctor\n');
  for (const r of results) {
    console.log(`  ${icon[r.status]} ${r.label}`);
    if (r.fix && r.status !== 'ok') console.log(`      → ${r.fix.split('\n').join('\n        ')}`);
  }
  const failed = results.filter((r) => r.status === 'fail').length;
  const warned = results.filter((r) => r.status === 'warn').length;
  console.log(
    `\n${failed === 0 ? 'Ready to test.' : `${failed} problem(s) to fix first.`}${warned ? ` ${warned} warning(s).` : ''}\n`,
  );
  process.exit(failed === 0 ? 0 : 1);
}

async function checkUrl(label: string, url: string): Promise<void> {
  try {
    const response = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(10_000) });
    const botCheck = response.headers.get('cf-mitigated') === 'challenge';
    if (botCheck)
      report(
        'warn',
        `${label} answered with a bot check (Cloudflare): ${url}`,
        'Browser tests may hit "verify you are human" pages. Ask for test traffic to be allowlisted, or test a local/staging copy.',
      );
    else if (response.status < 500) report('ok', `${label} reachable: ${url} (HTTP ${response.status})`);
    else
      report(
        'fail',
        `${label} returned HTTP ${response.status}: ${url}`,
        'The app may be down. Try again later or check the URL.',
      );
  } catch (error) {
    report(
      'fail',
      `${label} not reachable: ${url}`,
      `${(error as Error).message}. Check the URL, VPN, or that the app is running.`,
    );
  }
}

void main();
