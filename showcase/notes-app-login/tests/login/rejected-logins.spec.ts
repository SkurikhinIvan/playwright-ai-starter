// spec: specs/login.plan.md
// seed: tests/seed.spec.ts
import { test, expect } from '@app/fixtures';
import { buildPassword } from '@app/data/password.factory';
import { buildMadeUpCredentials } from '@core/data/credentials';

const LOGIN_URL = /\/notes\/app\/login$/;
const REJECTED_MESSAGE = 'Incorrect email address or password';

test.describe('Rejected logins', () => {
  test(
    'a login that matches no account is refused with an error message @smoke',
    { annotation: { type: 'scenario', description: '2.1' } },
    async ({ loginPage, page }) => {
      const nobody = buildMadeUpCredentials();
      const password = buildPassword(10);

      // 1. Open the login page
      await loginPage.open();

      // 2. Type a made-up email into Email address
      // 3. Type a made-up password of 10 characters into Password
      // 4. Click the Login button
      await loginPage.logIn(nobody.email, password);

      await expect(loginPage.errorMessage, 'the login should be refused').toHaveText(REJECTED_MESSAGE);
      await expect(page).toHaveURL(LOGIN_URL);
      await expect(loginPage.emailInput).toHaveValue(nobody.email);
      await expect(loginPage.passwordInput).toHaveValue(password);

      // 5. Go to /notes/app
      await loginPage.visitHome();

      await expect(loginPage.welcomeHeading, 'the visitor should not be signed in').toBeVisible();
      await expect(loginPage.addNoteButton, 'a visitor cannot add notes').toHaveCount(0);
    },
  );

  test(
    'the error message can be closed @regression',
    { annotation: { type: 'scenario', description: '2.2' } },
    async ({ loginPage }) => {
      const nobody = buildMadeUpCredentials();

      // 1. Open the login page
      await loginPage.open();

      // 2. Log in with a made-up email and password
      await loginPage.logIn(nobody.email, buildPassword(10));
      await expect(loginPage.errorMessage, 'the login should be refused').toHaveText(REJECTED_MESSAGE);

      // 3. Click the close (x) button on the message
      await loginPage.closeError();

      await expect(loginPage.errorMessage, 'the message should be gone').toBeHidden();
      await expect(loginPage.emailInput, 'the email should be kept').toHaveValue(nobody.email);
    },
  );
});
