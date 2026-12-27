import { test, expect } from '@toolshop/fixtures';
import { toolshopEndpoints as ep } from '@toolshop/api/endpoints';

test.describe('Products API @api', () => {
  test('lists products in pages that match the schema @smoke', async ({ api }) => {
    const page1 = await api.call(ep.listProducts, { query: { page: 1 } });

    expect(page1.current_page).toBe(1);
    expect(page1.data.length).toBeGreaterThan(0);
    expect(page1.data.length).toBeLessThanOrEqual(page1.per_page);
  });

  test('returns a single product by id', async ({ api }) => {
    const { data } = await api.call(ep.listProducts, { query: { page: 1 } });
    const first = data[0];

    const product = await api.call(ep.getProduct, { params: { id: first.id } });

    expect(product).toMatchObject({ id: first.id, name: first.name, price: first.price });
  });

  test('search only returns matching products', async ({ api }) => {
    const result = await api.call(ep.searchProducts, { query: { q: 'hammer' } });

    expect(result.data.length).toBeGreaterThan(0);
    for (const product of result.data) {
      expect(product.name.toLowerCase()).toContain('hammer');
    }
  });

  test('unknown product id returns 404', async ({ api }) => {
    const response = await api.send(ep.getProduct, { params: { id: 'does-not-exist' } });

    expect(response.status()).toBe(404);
  });
});
