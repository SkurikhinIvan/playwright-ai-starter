import { test, expect } from '@toolshop/fixtures';
import { toolshopEndpoints as ep } from '@toolshop/api/endpoints';
import { sumMoney } from '@toolshop/utils/money';

test.describe('Shopping cart', () => {
  test('adding a product updates the cart count and total @regression', async ({ api, productPage, cartPage }) => {
    // The public demo changes its stock now and then, so pick a product that can be bought today
    // instead of a fixed one. Rentals use a different page, so leave them out.
    const { data: products } = await api.call(ep.listProducts);
    const product = products.find((p) => p.in_stock && !p.is_rental);
    test.skip(!product, 'No product on the first page of the demo shop is in stock right now');

    await productPage.openById(product!.id);
    const unitPrice = await productPage.unitPrice();

    await productPage.addToCart(2);

    await expect(productPage.header.cartQuantity, 'cart badge should show 2 items').toHaveText('2');

    await productPage.header.openMenuIfCollapsed();
    await productPage.header.goToCart();
    await cartPage.waitUntilLoaded();
    await expect(cartPage.productTitles).toContainText([product!.name]);
    expect(await cartPage.totalAmount(), `cart total should be 2 × $${unitPrice}`).toBe(sumMoney(unitPrice, unitPrice));
  });
});
