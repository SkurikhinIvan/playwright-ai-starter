import { test as setup, expect, AUTH } from '@app/fixtures';
import { testAccount } from '@core/auth/accounts';
import { accounts } from '@app/accounts';

setup('log in once and save the session', async ({ loginPage, page, request, browser }) => {
  const account = await testAccount(accounts, { request, browser }); // created, or from .env
  await loginPage.open();
  await loginPage.logIn(account.email, account.password);
  await expect(loginPage.addNoteButton, 'My Notes should appear after logging in').toBeVisible();
  await page.context().storageState({ path: AUTH.user });
});
