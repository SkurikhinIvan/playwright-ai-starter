import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '@core/utils/step';
import { isVisibleWithin } from '@core/helpers';

/** The top navigation bar. Shared by every page, so it lives in components/. */
export class Header {
  readonly root: Locator;
  readonly menuToggle: Locator;
  readonly mainMenu: Locator;
  readonly signIn: Locator;
  readonly userMenu: Locator;
  readonly cartLink: Locator;
  readonly cartQuantity: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('navigation').first();
    this.menuToggle = page.getByRole('button', { name: 'Toggle navigation' });
    this.mainMenu = page.getByRole('menubar', { name: 'Main menu' });
    this.signIn = page.getByTestId('nav-sign-in');
    this.userMenu = page.getByTestId('nav-menu');
    this.cartLink = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  /** On phones the menu is hidden behind a "hamburger" button. Opens it if needed. */
  async openMenuIfCollapsed(): Promise<void> {
    await step('Open the mobile menu if it is collapsed', async () => {
      // Wait briefly: an instant isVisible() can miss the button while the page is still rendering.
      if (await isVisibleWithin(this.menuToggle, 1_500)) {
        await this.menuToggle.click();
        await expect(this.mainMenu).toBeVisible();
      }
    });
  }

  async goToCart(): Promise<void> {
    await step('Open the cart', async () => {
      await this.cartLink.click();
      await expect(this.page).toHaveURL(/\/checkout/);
    });
  }
}
