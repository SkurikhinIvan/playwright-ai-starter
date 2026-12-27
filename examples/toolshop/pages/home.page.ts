import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '@core/utils/step';
import { clickIfVisible } from '@core/helpers';
import { Header } from '../components/header.component';

/**
 * Page object rules (see knowledge/conventions.md):
 *  - Locators and actions only. Assertions about business results stay in tests.
 *  - Prefer getByRole / getByLabel / getByTestId over CSS.
 *  - Wrap actions in step() so reports read like plain English.
 */
export class HomePage {
  readonly header: Header;
  readonly productCards: Locator;
  readonly productNames: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly searchCaption: Locator;
  readonly resultsSummary: Locator;
  readonly filtersToggle: Locator;

  constructor(private readonly page: Page) {
    this.header = new Header(page);
    this.productCards = page.locator('a.card');
    this.productNames = page.getByTestId('product-name');
    this.searchBox = page.getByTestId('search-query');
    this.searchButton = page.getByTestId('search-submit');
    this.searchCaption = page.getByTestId('search-caption');
    this.resultsSummary = page.getByText(/products? found for/);
    // On phones, search and filters are hidden behind a "Filters" button.
    this.filtersToggle = page.getByRole('button', { name: 'Filters' });
  }

  async open(): Promise<void> {
    await step('Open the home page', async () => {
      await this.page.goto('/');
      await expect(this.productCards.first()).toBeVisible();
    });
  }

  async search(term: string): Promise<void> {
    await step(`Search for "${term}"`, async () => {
      await clickIfVisible(this.filtersToggle, 1_500); // only shown on phones
      await this.searchBox.fill(term);
      await this.searchButton.click();
      await expect(this.searchCaption).toContainText(term);
      await expect(this.resultsSummary).toContainText(term);
    });
  }

  async openProduct(name: string): Promise<void> {
    await step(`Open product "${name}"`, async () => {
      await this.productCards
        .filter({ has: this.page.getByTestId('product-name').getByText(name, { exact: true }) })
        .first()
        .click();
      await expect(this.page).toHaveURL(/\/product\//);
    });
  }
}
