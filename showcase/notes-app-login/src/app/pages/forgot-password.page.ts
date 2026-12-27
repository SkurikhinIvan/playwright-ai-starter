import { type Locator, type Page } from '@playwright/test';

/**
 * Forgot password page: /notes/app/forgot-password
 * Only what the login page's link test needs; the page has not been explored yet.
 */
export class ForgotPasswordPage {
  readonly heading: Locator;
  /** Only for checking it is shown. Never click it: it sends an email. */
  readonly sendResetLinkButton: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { level: 1, name: 'Reset your password' });
    this.sendResetLinkButton = page.getByRole('button', { name: 'Send me reset link' });
  }
}
