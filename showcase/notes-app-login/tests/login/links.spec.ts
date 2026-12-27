// spec: specs/login.plan.md
// seed: tests/seed.spec.ts
import { test, expect } from '@app/fixtures';

test.describe('Links', () => {
  test(
    'Forgot password opens the password reset page @regression',
    { annotation: { type: 'scenario', description: '4.1' } },
    async ({ loginPage, forgotPasswordPage, page }) => {
      // 1. Open the login page
      await loginPage.open();

      // 2. Click the Forgot password link
      await loginPage.openForgotPassword();

      await expect(page).toHaveURL(/\/notes\/app\/forgot-password$/);
      await expect(forgotPasswordPage.heading, 'the password reset page should be shown').toBeVisible();
      // Only check the button: clicking it would send an email
      await expect(forgotPasswordPage.sendResetLinkButton).toBeVisible();
    },
  );

  test(
    'Create a free account opens the register page @regression',
    { annotation: { type: 'scenario', description: '4.2' } },
    async ({ loginPage, registerPage, page }) => {
      // 1. Open the login page
      await loginPage.open();

      // 2. Click the Create a free account! link
      await loginPage.openCreateAccount();

      await expect(page).toHaveURL(/\/notes\/app\/register$/);
      await expect(registerPage.heading, 'the register page should be shown').toBeVisible();
    },
  );
});
