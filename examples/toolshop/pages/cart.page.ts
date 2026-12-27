import { expect, type Locator, type Page } from '@playwright/test';
import { parseMoney } from '@toolshop/utils/money';

export class CartPage {
  readonly rows: Locator;
  readonly productTitles: Locator;
  readonly total: Locator;

  constructor(page: Page) {
    this.rows = page.locator('tbody tr');
    this.productTitles = page.getByTestId('product-title');
    this.total = page.getByTestId('cart-total');
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.productTitles.first()).toBeVisible();
  }

  async totalAmount(): Promise<number> {
    return parseMoney(await this.total.innerText());
  }
}
