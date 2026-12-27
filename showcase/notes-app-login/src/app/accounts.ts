/**
 * How the framework creates and deletes test accounts on the Notes App.
 *
 * It uses the Notes API (API_URL), so no form is filled in. Every run creates a throwaway
 * account on an example.com address and deletes it afterwards.
 * See "Test accounts" in knowledge/conventions.md.
 */
import { expect, type APIRequestContext } from '@playwright/test';
import { faker } from '@faker-js/faker';
import type { AccountSource, TestAccount } from '@core/auth/accounts';
import { env } from '@core/config/env';
import { uniqueId } from '@core/utils/unique';

/** Signs the account in through the API and returns its token. */
async function apiToken(request: APIRequestContext, account: TestAccount): Promise<string> {
  const response = await request.post(`${env.API_URL}/users/login`, {
    data: { email: account.email, password: account.password },
  });
  expect(response.status(), `signing in ${account.email} through the API`).toBe(200);
  const body = (await response.json()) as { data: { token: string } };
  return body.data.token;
}

export const accounts: AccountSource | undefined = {
  async create({ request }) {
    const account = {
      name: uniqueId('qa'),
      email: `${uniqueId('qa')}@example.com`,
      password: faker.internet.password({ length: 20 }),
    };
    const response = await request.post(`${env.API_URL}/users/register`, { data: account });
    expect(response.status(), 'creating a test account').toBe(201);
    return account;
  },

  async remove(account, { request }) {
    const token = await apiToken(request, account);
    const response = await request.delete(`${env.API_URL}/users/delete-account`, {
      headers: { 'x-auth-token': token },
    });
    expect(response.status(), `deleting the test account ${account.email}`).toBe(200);
  },
};
