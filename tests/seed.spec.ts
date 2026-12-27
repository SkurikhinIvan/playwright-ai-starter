/**
 * Seed for the AI agents: the starting point when they open a browser.
 *
 * Before exploring, Playwright's MCP server runs this test with the same settings
 * as your other tests (BASE_URL, device, test id attribute) and hands the open page
 * to the agent. Keep it to ONE test. Your real checks go in other files.
 *
 * Pages behind a login use tests/seed.logged-in.spec.ts instead, which the
 * page-explorer agent creates when you explore your login page.
 */
import { test, expect } from '@app/fixtures';

test('seed', async ({ page, env }) => {
  // START_PATH is where your app starts: "/" unless it lives under a path like /app.
  await page.goto(env.START_PATH);
  // Wait until the app has drawn something real (many sites render after the page "loads").
  await expect(page.getByRole('heading').or(page.getByRole('link')).first()).toBeVisible();
});
