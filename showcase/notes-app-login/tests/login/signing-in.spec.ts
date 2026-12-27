// spec: specs/login.plan.md
// seed: tests/seed.spec.ts
import { test, expect } from '@app/fixtures';
import { buildPassword } from '@app/data/password.factory';
import { buildMadeUpCredentials } from '@core/data/credentials';

const MY_NOTES_URL = /\/notes\/app$/;

test.describe('Signing in', () => {
  test(
    'signing in with a correct email and password opens My Notes @smoke @destructive',
    { annotation: { type: 'scenario', description: '1.1' } },
    async ({ newAccount, loginPage, page }) => {
      // 1. Open the login page as a new customer created for this test
      await loginPage.open();
      await expect(loginPage.heading).toBeVisible();

      // 2. Type the customer's email into Email address
      // 3. Type the customer's password into Password
      // 4. Click the Login button
      await loginPage.logIn(newAccount.email, newAccount.password);

      await expect(page).toHaveURL(MY_NOTES_URL);
      await expect(loginPage.addNoteButton, 'the customer should be signed in').toBeVisible();
      await expect(loginPage.noNotesMessage, 'a new customer has no notes').toBeVisible();
    },
  );

  test(
    'pressing Enter in the password field submits the form @regression',
    { annotation: { type: 'scenario', description: '1.2' } },
    async ({ loginPage }) => {
      const nobody = buildMadeUpCredentials();

      // 1. Open the login page
      await loginPage.open();

      // 2. Type a made-up email into Email address
      // 3. Type a made-up password of 10 characters into Password
      // 4. Press Enter
      await loginPage.logInWithEnter(nobody.email, buildPassword(10));

      await expect(loginPage.errorMessage, 'the form should have been sent').toHaveText(
        'Incorrect email address or password',
      );
    },
  );

  test(
    'a signed-in user is still signed in after reloading the page @regression @destructive',
    { annotation: { type: 'scenario', description: '1.3' } },
    async ({ newAccount, loginPage, page }) => {
      // 1. Open the login page as a new customer created for this test
      await loginPage.open();

      // 2. Log in with the customer's email and password
      await loginPage.logIn(newAccount.email, newAccount.password);
      await expect(loginPage.addNoteButton, 'the customer should be signed in').toBeVisible();

      // 3. Reload the page
      await page.reload();

      await expect(page).toHaveURL(MY_NOTES_URL);
      await expect(loginPage.addNoteButton, 'the customer should still be signed in').toBeVisible();
    },
  );

  test(
    'opening the login page while signed in goes to My Notes @regression @destructive',
    { annotation: { type: 'scenario', description: '1.4' } },
    async ({ newAccount, loginPage, page }) => {
      // 1. Open the login page as a new customer created for this test
      await loginPage.open();

      // 2. Log in with the customer's email and password
      await loginPage.logIn(newAccount.email, newAccount.password);
      await expect(loginPage.addNoteButton, 'the customer should be signed in').toBeVisible();

      // 3. Go to /notes/app/login
      await loginPage.visit();

      await expect(page).toHaveURL(MY_NOTES_URL);
      await expect(loginPage.addNoteButton, 'My Notes should be shown').toBeVisible();
      await expect(loginPage.emailInput, 'the login form should not be shown').toBeHidden();
    },
  );
});
