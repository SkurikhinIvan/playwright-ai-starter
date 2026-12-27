import { test, expect, AUTH } from '@toolshop/fixtures';

test.describe('Customer account', () => {
  test.describe('with a saved session', () => {
    // Reuses the login saved by auth.setup.ts: no login steps needed here.
    test.use({ storageState: AUTH.customer });

    test('logged-in customer sees their name in the header @smoke', async ({ page, homePage }) => {
      await page.goto('/account');
      await homePage.header.openMenuIfCollapsed();
      await expect(homePage.header.userMenu).toContainText('Jane Doe');
    });
  });

  test('a brand-new customer can log in @regression @destructive', async ({
    page,
    loginPage,
    homePage,
    newCustomer,
  }) => {
    // newCustomer was created through the API just for this test,
    // and is deleted automatically afterwards (see fixtures.ts).
    await loginPage.open();
    await loginPage.logIn(newCustomer.email, newCustomer.password);

    await expect(page).toHaveURL(/\/account/);
    await homePage.header.openMenuIfCollapsed();
    await expect(homePage.header.userMenu).toContainText(`${newCustomer.first_name} ${newCustomer.last_name}`);
  });

  test('wrong password shows an error @regression', async ({ loginPage }) => {
    // Never use a shared account for failed logins: Toolshop locks an account
    // after 3 failures, which would break every other test (and other people).
    await loginPage.open();
    await loginPage.logIn(`no-such-user-${Date.now()}@example.com`, 'definitely-wrong');

    await expect(loginPage.error).toContainText('Invalid email or password');
  });
});
