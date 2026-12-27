/**
 * YOUR app's fixtures. Start here when you plug in your own website.
 *
 * 1. Create page objects in src/app/pages (see examples/toolshop/pages for the pattern).
 * 2. Register them below, so tests can ask for them by name.
 * 3. In tests, import { test, expect } from '@app/fixtures'.
 *
 * The page-explorer agent fills this in for you, one page at a time (see knowledge/workflow.md).
 */
import path from 'node:path';
import { test as core, expect } from '@core/fixtures';
import { newAccountFixture, type TestAccount } from '@core/auth/accounts';
import { accounts } from './accounts';
import { ForgotPasswordPage } from './pages/forgot-password.page';
import { LoginPage } from './pages/login.page';
import { RegisterPage } from './pages/register.page';

/**
 * Where the saved login session lives. tests/auth.setup.ts creates it (after you explore
 * your login page), and logged-in tests use it with: test.use({ storageState: AUTH.user })
 * The .auth folder is ignored by git.
 */
export const AUTH = {
  user: path.join(__dirname, '../../.auth/user.json'),
};

interface AppFixtures {
  loginPage: LoginPage;
  forgotPasswordPage: ForgotPasswordPage;
  registerPage: RegisterPage;
  /** A brand-new account for this test only, deleted afterwards (see src/app/accounts.ts). */
  newAccount: TestAccount;
}

export const test = core.extend<AppFixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  forgotPasswordPage: async ({ page }, use) => use(new ForgotPasswordPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  newAccount: newAccountFixture(accounts),
});

export { expect };
