/**
 * How the framework creates and deletes test accounts on YOUR site.
 *
 * Fill this in and the framework creates a throwaway account for every test run (and deletes it
 * afterwards), so there is no shared password to keep in .env. The page-explorer agent writes it
 * when it explores your sign-up page. See "Test accounts" in knowledge/conventions.md.
 *
 * Leave it as `undefined` if your site can't create accounts on the fly (invite only, email
 * confirmation, CAPTCHA). Then tests log in with USER_EMAIL / USER_PASSWORD from .env.
 *
 * Example, for a site with a sign-up API:
 *
 *   export const accounts: AccountSource = {
 *     async create({ request }) {
 *       const account = { email: `${uniqueId("qa")}@example.com`, password: `Pw-${uniqueId()}!` };
 *       const response = await request.post('/api/users', { data: account });
 *       expect(response.status(), 'creating a test account').toBe(201);
 *       return account;
 *     },
 *     async remove(account, { request }) {
 *       await request.delete(`/api/users/${encodeURIComponent(account.email)}`);
 *     },
 *   };
 */
import type { AccountSource } from '@core/auth/accounts';

export const accounts: AccountSource | undefined = undefined;
