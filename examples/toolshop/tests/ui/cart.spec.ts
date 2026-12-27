import { test, expect } from '@toolshop/fixtures';
import { sumMoney } from '@toolshop/utils/money';

test.describe('Shopping cart', () => {
  test('adding a product updates the cart count and total @regression', async ({ homePage, productPage, cartPage }) => {
    await homePage.open();
    await homePage.openProduct('Combination Pliers');
    const unitPrice = await productPage.unitPrice();

    await productPage.addToCart(2);

    await expect(productPage.header.cartQuantity, 'cart badge should show 2 items').toHaveText('2');

    await productPage.header.openMenuIfCollapsed();
    await productPage.header.goToCart();
    await cartPage.waitUntilLoaded();
    await expect(cartPage.productTitles).toContainText(['Combination Pliers']);
    expect(await cartPage.totalAmount(), `cart total should be 2 × $${unitPrice}`).toBe(sumMoney(unitPrice, unitPrice));
  });
});
