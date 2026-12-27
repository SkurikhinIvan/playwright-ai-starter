import { test, expect } from '@app/fixtures';

test('Login page shows its main parts @smoke', async ({ loginPage }) => {
  await loginPage.open();

  await expect(loginPage.heading).toBeVisible();
  await expect(loginPage.emailInput).toBeVisible();
  await expect(loginPage.passwordInput).toBeVisible();
  await expect(loginPage.loginButton).toBeVisible();
  await expect(loginPage.forgotPasswordLink).toBeVisible();
  await expect(loginPage.createAccountLink).toBeVisible();
  await expect(loginPage.googleLoginLink).toBeVisible();
  await expect(loginPage.linkedInLoginLink).toBeVisible();
});
