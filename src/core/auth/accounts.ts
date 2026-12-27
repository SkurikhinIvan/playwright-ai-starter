/**
 * Test accounts: who the tests log in as.
 *
 * Two ways to get an account, decided by the TEST_ACCOUNT setting:
 *   created  The framework signs up a brand-new throwaway account at the start of the run and
 *            deletes it at the end. Nothing to maintain, nothing shared, no lockouts.
 *            Needs src/app/accounts.ts to say HOW to create and delete an account on your site
 *            (through its API, or through the sign-up form).
 *   env      The fixed account in .env (USER_EMAIL / USER_PASSWORD). Use it when your site can't
 *            create accounts on the fly (invite only, email confirmation, CAPTCHA), or for production.
 *   auto     (default) "created" when src/app/accounts.ts can create accounts and the environment
 *            isn't read-only; otherwise "env".
 *
 * tests/auth.setup.ts calls testAccount() to get the account and logs in once.
 * tests/auth.teardown.ts calls removeTestAccount() after all tests to delete a created account.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, type APIRequestContext, type Browser } from '@playwright/test';
import { env } from '../config/env';

/** Login details of one account. Add any fields your site needs (name, username...). */
export interface TestAccount {
  email: string;
  password: string;
  [field: string]: string;
}

/** What the framework needs to know to make and remove accounts on your site. */
export interface AccountSource {
  /** Creates a brand-new account and returns its login details. Use unique values (see buildAccount helpers). */
  create(tools: { request: APIRequestContext; browser: Browser }): Promise<TestAccount>;
  /** Deletes an account that create() made. Optional: leave it out if your site can't delete accounts. */
  remove?(account: TestAccount, tools: { request: APIRequestContext; browser: Browser }): Promise<void>;
}

/** Where a created account's details are kept during a run (ignored by git). */
export const ACCOUNT_FILE = path.resolve(__dirname, '../../../.auth/account.json');

/**
 * The account for this run: the .env account or a newly created one (see TEST_ACCOUNT above).
 * Skips the calling test with a plain-English reason when there is no way to get one.
 */
export async function testAccount(
  source: AccountSource | undefined,
  tools: { request: APIRequestContext; browser: Browser },
): Promise<TestAccount> {
  const fromEnv =
    env.USER_EMAIL && env.USER_PASSWORD ? { email: env.USER_EMAIL, password: env.USER_PASSWORD } : undefined;
  const canCreate = !!source && !env.READ_ONLY;
  const mode = env.TEST_ACCOUNT === 'auto' ? (canCreate ? 'created' : 'env') : env.TEST_ACCOUNT;

  if (mode === 'env') {
    if (fromEnv) return fromEnv;
    test.skip(
      true,
      'No test account: set USER_EMAIL and USER_PASSWORD in .env' +
        (source ? '.' : ', or describe how to create accounts in src/app/accounts.ts (see knowledge/conventions.md).'),
    );
  }

  if (!source) test.skip(true, 'TEST_ACCOUNT=created, but src/app/accounts.ts does not say how to create an account.');
  if (env.READ_ONLY) test.skip(true, 'TEST_ACCOUNT=created is not allowed when READ_ONLY=true (it would create data).');

  const account = await test.step('Create a throwaway test account', () => source!.create(tools));
  fs.mkdirSync(path.dirname(ACCOUNT_FILE), { recursive: true });
  fs.writeFileSync(ACCOUNT_FILE, JSON.stringify({ ...account, createdAt: new Date().toISOString() }, null, 2));
  return account;
}

/** The account the run logged in with, if one was created (for tests that need its name or email). */
export function createdAccount(): TestAccount | undefined {
  if (!fs.existsSync(ACCOUNT_FILE)) return undefined;
  return JSON.parse(fs.readFileSync(ACCOUNT_FILE, 'utf8')) as TestAccount;
}

/** Deletes the account testAccount() created, if any. Safe to call when nothing was created. */
export async function removeTestAccount(
  source: AccountSource | undefined,
  tools: { request: APIRequestContext; browser: Browser },
): Promise<void> {
  const account = createdAccount();
  if (!account) return;
  if (source?.remove) {
    await test.step(`Delete the throwaway test account ${account.email}`, () => source.remove!(account, tools));
  }
  fs.rmSync(ACCOUNT_FILE, { force: true });
}

/**
 * Fixture for tests that need an account of their own (for example "delete my account", or
 * anything that changes account settings). Creates a fresh account and deletes it after the test.
 *
 * In src/app/fixtures.ts:   newAccount: newAccountFixture(accounts),
 * In a test:                test('...', async ({ newAccount }) => { ... newAccount.email ... })
 */
export function newAccountFixture(source: AccountSource | undefined) {
  return async (
    {
      request,
      browser,
      cleanup,
    }: {
      request: APIRequestContext;
      browser: Browser;
      cleanup: { add(label: string, run: () => Promise<unknown>): void };
    },
    use: (account: TestAccount) => Promise<void>,
  ): Promise<void> => {
    if (!source)
      test.skip(true, 'This test needs its own account, but src/app/accounts.ts does not say how to create one.');
    if (env.READ_ONLY) test.skip(true, 'This test creates an account, which is not allowed when READ_ONLY=true.');
    const tools = { request, browser };
    const account = await test.step('Create a throwaway account for this test', () => source!.create(tools));
    if (source!.remove) cleanup.add(`Delete account ${account.email}`, () => source!.remove!(account, tools));
    await use(account);
  };
}
