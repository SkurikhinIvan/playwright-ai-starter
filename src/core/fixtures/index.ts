/**
 * Core fixtures: the building blocks every test can ask for by name.
 *
 *   test('example', async ({ page, api, cleanup, db, env }) => { ... })
 *
 * - env      Validated settings for the current environment
 * - api      Typed API client pointed at API_URL
 * - cleanup  Register things to delete after the test (runs even if the test fails)
 * - db       Database client (the test is skipped with a clear note if no DB is configured)
 *
 * Your app's fixtures (page objects, factories) extend this file.
 * See src/app/fixtures.ts and examples/toolshop/fixtures.ts.
 */
import fs from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { env, dbConfigured, type Env } from '../config/env';
import { ApiClient } from '../api/api-client';
import { Cleanup } from '../data/cleanup';
import { formatBrowserLog, recordBrowserLog } from '../diagnostics/browser-log';
import { BOT_CHECK } from '../diagnostics/bot-check';
import { isBlockedUrl, parseBlockList } from '../config/block-urls';
import { createDbClient, type DbClient } from '../db/db-client';

const blockList = parseBlockList(env.BLOCK_URLS);

export interface CoreFixtures {
  env: Env;
  api: ApiClient;
  cleanup: Cleanup;
  db: DbClient;
}

interface CoreWorkerFixtures {
  workerDb: DbClient | undefined;
}

export const test = base.extend<CoreFixtures, CoreWorkerFixtures>({
  env: async ({}, use) => {
    await use(env);
  },

  api: async ({ playwright }, use) => {
    if (!env.API_URL) {
      test.skip(true, 'API_URL is not set for this environment');
    }
    const request = await playwright.request.newContext();
    await use(new ApiClient(request, env.API_URL!));
    await request.dispose();
  },

  // Every browser context skips the addresses in BLOCK_URLS (ads and the like), so they can't
  // cover buttons or slow tests down. The AI agents' browser uses this too (it starts from a seed test).
  context: async ({ context }, use) => {
    if (blockList.length > 0) {
      await context.route(
        (url) => isBlockedUrl(url, blockList),
        (route) => route.abort('blockedbyclient'),
      );
    }
    await use(context);
  },

  // Same `page` as always, plus two extras when a test fails:
  //  - browser-log.txt: console errors, JavaScript errors and failed requests (src/core/diagnostics/browser-log.ts)
  //  - a clear note if the site showed a "verify you are human" bot check (e.g. Cloudflare)
  page: async ({ page }, use, testInfo) => {
    const browserLog = env.BROWSER_LOG === 'off' ? undefined : recordBrowserLog(page);
    await use(page);
    browserLog?.stop();
    const failed = testInfo.status !== testInfo.expectedStatus;
    if (browserLog && (failed || env.BROWSER_LOG === 'always')) {
      const file = testInfo.outputPath('browser-log.txt');
      fs.writeFileSync(file, formatBrowserLog(browserLog, testInfo.titlePath.slice(1).join(' › ')));
      await testInfo.attach('browser-log', { path: file, contentType: 'text/plain' });
    }
    if (!failed) return;
    const text = await page
      .locator('body')
      .innerText({ timeout: 1_000 })
      .catch(() => '');
    if (BOT_CHECK.test(text)) {
      const note =
        'The site showed a "verify you are human" bot check (for example Cloudflare), so the page never loaded. ' +
        'This is not a bug in your app or test. Ask your team to allowlist test traffic, or test a local or staging ' +
        'copy without bot protection. See docs/troubleshooting.md.';
      testInfo.annotations.push({ type: 'blocked by bot protection', description: note });
      console.warn(`\n⚠ ${testInfo.title}: ${note}`);
    }
  },

  cleanup: async ({}, use) => {
    const cleanup = new Cleanup();
    await use(cleanup);
    await cleanup.runAll();
  },

  // One database connection per worker, opened only if a test asks for `db`.
  workerDb: [
    async ({}, use) => {
      if (!dbConfigured) {
        await use(undefined);
        return;
      }
      const client = await createDbClient(env);
      await use(client);
      await client.close();
    },
    { scope: 'worker' },
  ],

  db: async ({ workerDb }, use) => {
    test.skip(!workerDb, `Database not configured for "${env.TEST_ENV}". Set DB_CLIENT and DB_* to run this test.`);
    await use(workerDb!);
  },
});

export { expect };
