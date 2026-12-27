/**
 * Toolshop fixtures. They extend the core fixtures with:
 *  - page objects (homePage, productPage, loginPage, cartPage)
 *  - toolshopApi: API client with the Toolshop endpoints
 *  - newCustomer: a fresh customer created through the API and deleted afterwards
 *
 * Tests import { test, expect } from here instead of from '@playwright/test'.
 */
import path from 'node:path';
import { test as core, expect } from '@core/fixtures';
import { step } from '@core/utils/step';
import { toolshopEndpoints as ep } from './api/endpoints';
import { buildCustomer, type NewCustomer } from './data/customer.factory';
import type { User } from './api/schemas';
import { HomePage } from './pages/home.page';
import { ProductPage } from './pages/product.page';
import { LoginPage } from './pages/login.page';
import { CartPage } from './pages/cart.page';

/** Saved login sessions created by tests/setup/auth.setup.ts */
export const AUTH = {
  customer: path.join(__dirname, '../../.auth/toolshop-customer.json'),
};

type CreatedCustomer = NewCustomer & { id: string; token: string };

interface ToolshopFixtures {
  homePage: HomePage;
  productPage: ProductPage;
  loginPage: LoginPage;
  cartPage: CartPage;
  adminToken: string;
  newCustomer: CreatedCustomer;
}

export const test = core.extend<ToolshopFixtures>({
  homePage: async ({ page }, use) => use(new HomePage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),

  adminToken: async ({ api, env }, use) => {
    test.skip(!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD, 'ADMIN_EMAIL / ADMIN_PASSWORD not set');
    const { access_token } = await api.call(ep.login, {
      body: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
    });
    await use(access_token);
  },

  newCustomer: async ({ api, adminToken, cleanup }, use) => {
    const data = buildCustomer();
    const created = await step(`Create test customer ${data.email}`, async () => {
      const user: User = await api.call(ep.register, { body: data, expectStatus: 201 });
      cleanup.add(`Delete customer ${data.email}`, () =>
        api.withToken(adminToken).call(ep.deleteUser, { params: { id: user.id }, expectStatus: 204 }),
      );
      const { access_token } = await api.call(ep.login, { body: { email: data.email, password: data.password } });
      return { ...data, id: user.id, token: access_token };
    });
    await use(created);
  },
});

export { expect };
