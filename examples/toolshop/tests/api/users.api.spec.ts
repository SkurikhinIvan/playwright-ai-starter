import { test, expect } from '@toolshop/fixtures';
import { toolshopEndpoints as ep } from '@toolshop/api/endpoints';

test.describe('Users API @api', () => {
  test('a registered customer can log in and read their profile @destructive', async ({ api, newCustomer }) => {
    const me = await api.withToken(newCustomer.token).call(ep.me);

    expect(me).toMatchObject({
      id: newCustomer.id,
      email: newCustomer.email,
      first_name: newCustomer.first_name,
      last_name: newCustomer.last_name,
    });
  });

  test('login with wrong credentials is rejected', async ({ api }) => {
    // A made-up email, never a shared account: failed logins can lock real accounts.
    const response = await api.send(ep.login, {
      body: { email: `no-such-user-${Date.now()}@example.com`, password: 'wrong' },
    });

    expect(response.status()).toBe(401);
  });

  test('profile is not available without a token', async ({ api }) => {
    const response = await api.send(ep.me);

    expect(response.status()).toBe(401);
  });
});
