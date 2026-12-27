import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '@core/utils/step';
import { parseMoney } from '@toolshop/utils/money';
import { Header } from '../components/header.component';

export class ProductPage {
  readonly header: Header;
  readonly name: Locator;
  readonly price: Locator;
  readonly quantity: Locator;
  readonly addToCartButton: Locator;
  readonly confirmation: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.name = page.getByTestId('product-name');
    this.price = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.addToCartButton = page.getByTestId('add-to-cart');
    this.confirmation = page.getByRole('alert').filter({ hasText: 'added to shopping cart' });
  }

  async openById(id: string): Promise<void> {
    await step(`Open product page ${id}`, async () => {
      await this.page.goto(`/product/${id}`);
      await expect(this.name).toBeVisible();
    });
  }

  async unitPrice(): Promise<number> {
    return parseMoney(await this.price.innerText());
  }

  async addToCart(quantity = 1): Promise<void> {
    await step(`Add ${quantity} to the cart`, async () => {
      await this.quantity.fill(String(quantity));
      await this.addToCartButton.click();
      await expect(this.confirmation).toBeVisible();
    });
  }
}
