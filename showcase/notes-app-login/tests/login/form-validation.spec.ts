// spec: specs/login.plan.md
// seed: tests/seed.spec.ts
import { test, expect } from '@app/fixtures';
import { buildPassword } from '@app/data/password.factory';
import { buildMadeUpCredentials } from '@core/data/credentials';

const LOGIN_URL = /\/notes\/app\/login$/;
const REJECTED_MESSAGE = 'Incorrect email address or password';
const LENGTH_MESSAGE = 'Password should be between 6 and 30 characters';

test.describe('Form validation', () => {
  test(
    'submitting an empty form asks for the email and the password @regression',
    { annotation: { type: 'scenario', description: '3.1' } },
    async ({ loginPage, page }) => {
      // 1. Open the login page
      await loginPage.open();

      // 2. Click the Login button
      await loginPage.submit();

      await expect(loginPage.emailError, 'the email should be asked for').toHaveText('Email address is required');
      await expect(loginPage.passwordError, 'the password should be asked for').toHaveText('Password is required');
      await expect(page).toHaveURL(LOGIN_URL);
      await expect(loginPage.errorMessage, 'the form should not have been sent').toHaveCount(0);
    },
  );

  test(
    'a badly written email address is rejected @regression',
    { annotation: { type: 'scenario', description: '3.2' } },
    async ({ loginPage }) => {
      // 1. Open the login page
      await loginPage.open();

      // 2. Type not-an-email into Email address
      // 3. Type a password of 10 characters into Password
      // 4. Click the Login button
      await loginPage.logIn('not-an-email', buildPassword(10));

      await expect(loginPage.emailError, 'the email should be refused').toHaveText('Email address is invalid');
      await expect(loginPage.errorMessage, 'the form should not have been sent').toHaveCount(0);
    },
  );

  test(
    'a password shorter than 6 or longer than 30 characters is rejected @regression',
    { annotation: { type: 'scenario', description: '3.3' } },
    async ({ loginPage }) => {
      const nobody = buildMadeUpCredentials();

      // 1. Open the login page
      await loginPage.open();

      // 2. Type a made-up email into Email address
      // 3. Type a password of 5 characters into Password
      // 4. Click the Login button
      await loginPage.logIn(nobody.email, buildPassword(5));

      await expect(loginPage.passwordError, '5 characters should be too short').toHaveText(LENGTH_MESSAGE);
      await expect(loginPage.errorMessage, 'the form should not have been sent').toHaveCount(0);

      // 5. Replace the password with one of 31 characters
      // Empty the field first, so the length message of the first attempt is gone
      await loginPage.clearPassword();
      await expect(loginPage.passwordError).toHaveText('Password is required');
      await loginPage.enterPassword(buildPassword(31));

      // 6. Click the Login button
      await loginPage.submit();

      await expect(loginPage.passwordError, '31 characters should be too long').toHaveText(LENGTH_MESSAGE);
      await expect(loginPage.errorMessage, 'the form should not have been sent').toHaveCount(0);
    },
  );

  test(
    'passwords of exactly 6 and 30 characters pass the length check @regression',
    { annotation: { type: 'scenario', description: '3.4' } },
    async ({ loginPage }) => {
      // 1. Open the login page
      await loginPage.open();

      // 2. Log in with a made-up email and a password of 6 characters
      await loginPage.logIn(buildMadeUpCredentials().email, buildPassword(6));

      await expect(loginPage.errorMessage, 'the form should have been sent').toHaveText(REJECTED_MESSAGE);
      await expect(loginPage.passwordError, '6 characters should be allowed').toHaveCount(0);

      // 3. Open the login page again
      await loginPage.open();
      await expect(loginPage.errorMessage, 'the first message should be gone').toHaveCount(0);

      // 4. Log in with a made-up email and a password of 30 characters
      await loginPage.logIn(buildMadeUpCredentials().email, buildPassword(30));

      await expect(loginPage.errorMessage, 'the form should have been sent').toHaveText(REJECTED_MESSAGE);
      await expect(loginPage.passwordError, '30 characters should be allowed').toHaveCount(0);
    },
  );
});
