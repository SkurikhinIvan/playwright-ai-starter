import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '@core/utils/step';

/** Login page: /notes/app/login */
export class LoginPage {
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly forgotPasswordLink: Locator;
  readonly createAccountLink: Locator;
  /** Only for checking it is shown. Never click it: it needs a real Google account. */
  readonly googleLoginLink: Locator;
  /** Only for checking it is shown. Never click it: it needs a real LinkedIn account. */
  readonly linkedInLoginLink: Locator;
  /** The message under the email field (empty form or a badly written address). */
  readonly emailError: Locator;
  /** The message under the password field (empty, too short or too long). */
  readonly passwordError: Locator;
  /** The message above the form after a wrong email or password. */
  readonly errorMessage: Locator;
  readonly closeErrorButton: Locator;
  /**
   * The "+ Add Note" button of My Notes, which only a signed-in user sees. Use it to prove a login
   * worked: the address alone doesn't, because signed-out visitors get a welcome page there.
   */
  readonly addNoteButton: Locator;
  /** What My Notes says to a signed-in user who has no notes yet. */
  readonly noNotesMessage: Locator;
  /** The heading of the welcome page, which signed-out visitors get at /notes/app. */
  readonly welcomeHeading: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1, name: 'Login' });
    this.emailInput = page.getByLabel('Email address');
    this.passwordInput = page.getByLabel('Password');
    this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot password' });
    this.createAccountLink = page.getByRole('link', { name: 'Create a free account!' });
    this.googleLoginLink = page.getByRole('link', { name: 'Login with Google' });
    this.linkedInLoginLink = page.getByRole('link', { name: 'Login with LinkedIn' });
    this.emailError = page.getByText(/^Email address is (required|invalid)$/);
    this.passwordError = page.getByText(/^Password (is required|should be between 6 and 30 characters)$/);
    // The message and its close button have no role or name, so test ids are the best option.
    this.errorMessage = page.getByTestId('alert-message');
    this.closeErrorButton = page.getByTestId('alert-close');
    this.addNoteButton = page.getByRole('button', { name: '+ Add Note' });
    this.noNotesMessage = page.getByRole('heading', { name: "You don't have any notes in all categories" });
    this.welcomeHeading = page.getByRole('heading', { level: 1, name: 'Welcome to Notes App' });
  }

  async open(): Promise<void> {
    await step('Open the login page', async () => {
      await this.page.goto('/notes/app/login');
      await expect(this.loginButton).toBeVisible();
    });
  }

  async logIn(email: string, password: string): Promise<void> {
    await step(`Log in as ${email}`, async () => {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);
      await this.loginButton.click();
    });
  }

  /** Goes to the login address without waiting for the form: a signed-in user is sent to My Notes. */
  async visit(): Promise<void> {
    await step('Go to the login page address', async () => {
      await this.page.goto('/notes/app/login');
    });
  }

  /** Goes to /notes/app: visitors get the welcome page there, signed-in users get My Notes. */
  async visitHome(): Promise<void> {
    await step('Go to the app home address', async () => {
      await this.page.goto('/notes/app');
    });
  }

  async logInWithEnter(email: string, password: string): Promise<void> {
    await step(`Log in as ${email} by pressing Enter`, async () => {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);
      await this.passwordInput.press('Enter');
    });
  }

  /** Presses the Login button with whatever is in the fields now. */
  async submit(): Promise<void> {
    await step('Click the Login button', async () => {
      await this.loginButton.click();
    });
  }

  async clearPassword(): Promise<void> {
    await step('Clear the password field', async () => {
      await this.passwordInput.clear();
    });
  }

  /** Types into Password without sending the form. */
  async enterPassword(password: string): Promise<void> {
    await step(`Type a password of ${password.length} characters`, async () => {
      await this.passwordInput.fill(password);
    });
  }

  async openForgotPassword(): Promise<void> {
    await step('Click the Forgot password link', async () => {
      await this.forgotPasswordLink.click();
    });
  }

  async openCreateAccount(): Promise<void> {
    await step('Click the Create a free account! link', async () => {
      await this.createAccountLink.click();
    });
  }

  /** How wide the page content is, in CSS pixels. More than the screen width means sideways scrolling. */
  async contentWidth(): Promise<number> {
    return step('Measure how wide the page content is', async () =>
      this.page.evaluate(() => document.documentElement.scrollWidth),
    );
  }

  async closeError(): Promise<void> {
    await step('Close the error message', async () => {
      // The login page is wider than a phone screen (scenario 5.1), so a phone browser shifts the
      // view sideways. Playwright's click() then checks a spot beside the button and gives up,
      // although nothing covers it. In that case only, tap the button where it is on the screen.
      // The browser decides what the tap hits, so a button that really is covered stays untouched.
      const shiftedSideways = await this.page.evaluate(() => (window.visualViewport?.offsetLeft ?? 0) > 0);
      if (!shiftedSideways) {
        await this.closeErrorButton.click();
        return;
      }
      await this.closeErrorButton.scrollIntoViewIfNeeded();
      const box = await this.closeErrorButton.boundingBox();
      if (!box) throw new Error('The close button of the error message is not shown');
      await this.page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    });
  }
}
