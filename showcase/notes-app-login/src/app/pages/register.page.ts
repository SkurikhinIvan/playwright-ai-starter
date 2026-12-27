import { type Locator, type Page } from '@playwright/test';

/**
 * Register page: /notes/app/register
 * Only what the login page's link test needs; the page has not been explored yet.
 */
export class RegisterPage {
  readonly heading: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { level: 1, name: 'Register' });
  }
}
