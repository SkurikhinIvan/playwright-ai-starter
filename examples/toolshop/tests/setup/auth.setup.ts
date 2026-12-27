/**
 * Logs in once through the UI and saves the session (cookies + localStorage).
 * Tests that need a logged-in user reuse it with:
 *   test.use({ storageState: AUTH.customer });
 * so they don't sign in again in every test.
 */
import { test as setup, expect, AUTH } from '@toolshop/fixtures';

setup('log in as the demo customer', async ({ page, loginPage, env }) => {
  setup.skip(!env.USER_EMAIL || !env.USER_PASSWORD, 'USER_EMAIL / USER_PASSWORD not set');

  await loginPage.open();
  await loginPage.logIn(env.USER_EMAIL!, env.USER_PASSWORD!);
  await expect(page).toHaveURL(/\/account/);
  await page.context().storageState({ path: AUTH.customer });
});
