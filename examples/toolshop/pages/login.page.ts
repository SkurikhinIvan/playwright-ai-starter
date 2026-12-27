import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '@core/utils/step';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByTestId('email');
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-submit');
    this.error = page.getByTestId('login-error');
  }

  async open(): Promise<void> {
    await step('Open the login page', async () => {
      await this.page.goto('/auth/login');
      await expect(this.email).toBeVisible();
    });
  }

  async logIn(email: string, password: string): Promise<void> {
    await step(`Log in as ${email}`, async () => {
      await this.email.fill(email);
      await this.password.fill(password);
      await this.submit.click();
    });
  }
}
