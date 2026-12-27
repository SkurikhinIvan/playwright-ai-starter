import { test, expect, AUTH } from '@app/fixtures';

test.use({ storageState: AUTH.user });

test('seed (logged in)', async ({ page, env, loginPage }) => {
  // My Notes, the page a user lands on after logging in.
  await page.goto(env.START_PATH);
  // Signed-out visitors get a welcome page at the same address, so check for a signed-in element.
  await expect(loginPage.addNoteButton).toBeVisible();
});
