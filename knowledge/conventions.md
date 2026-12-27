# Conventions

How code is written in this project. Agents follow these rules exactly; humans should too. Working examples of every rule are in `examples/toolshop/`.

## Where things go

| What | Where | Example |
|---|---|---|
| Page object | `src/app/pages/<page>.page.ts` | `src/app/pages/home.page.ts` → `class HomePage` |
| Shared part of many pages | `src/app/components/<name>.component.ts` | header, footer, cookie banner, date picker |
| Test data builders | `src/app/data/<thing>.factory.ts` | `buildCustomer()` |
| Made-up logins for "wrong login" tests | `buildMadeUpCredentials()` from `@core/data/credentials` | `nobody_x7k2…@example.com` |
| Fixtures (register page objects) | `src/app/fixtures.ts` | `homePage: async ({ page }, use) => use(new HomePage(page))` |
| Tests for one page | `tests/<page>/<feature>.spec.ts` | `tests/home/search.spec.ts` |
| Page check (locators work) | `tests/<page>/<page>.page-check.spec.ts` | written by page-explorer |
| Log in once | `tests/auth.setup.ts` | saves the session to `.auth/user.json` |
| Test plans | `specs/<page>.plan.md` | `specs/home.plan.md` |
| npm script for one page | `test:<page>` in `package.json`, added with `npm run page-script -- <page>` | `npm run test:home` |

File and folder names are lowercase with dashes: `order-history.page.ts`, `tests/order-history/`.

## Imports

```ts
import { test, expect } from '@app/fixtures';          // in every test, never from '@playwright/test'
import { step } from '@core/utils/step';               // in page objects
import { isVisibleWithin, clickIfVisible } from '@core/helpers';
import { expectNoA11yViolations } from '@core/a11y/a11y';
```

`@core/*` is the framework, `@app/*` is your app. Never edit `src/core/` to make one test work.

## Page objects

```ts
import { expect, type Locator, type Page } from '@playwright/test';
import { step } from '@core/utils/step';

/** Search results page: /search?q=... */
export class SearchPage {
  readonly heading: Locator;
  readonly results: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.results = page.getByRole('listitem').filter({ has: page.getByRole('link') });
  }

  async open(term: string): Promise<void> {
    await step(`Open search results for "${term}"`, async () => {
      await this.page.goto(`/search?q=${encodeURIComponent(term)}`);
      await expect(this.heading).toBeVisible(); // ready check only
    });
  }

  async openResult(name: string): Promise<void> {
    await step(`Open result "${name}"`, async () => {
      await this.results.getByRole('link', { name }).click();
    });
  }
}
```

Rules:

1. **Locators are `readonly` fields** set in the constructor. Name them for what the user sees: `searchBox`, `addToCartButton`, `errorMessage`.
2. **Methods are user actions**, named as verbs: `open()`, `search(term)`, `logIn(email, password)`, `addToCart(quantity)`.
3. **Every method body is wrapped in `step('<plain English>')`** so reports read like a manual test.
4. **`open()` goes to the page and waits until it is ready** (one `expect(...).toBeVisible()` on a key element). That ready check is the only assertion allowed in a page object. Business checks belong in tests.
5. **Methods that read values return them** (`async totalAmount(): Promise<number>`) and tests assert on them.
6. **Shared parts become components** used by many page objects: `readonly header = new Header(page)`. Before creating one, check `src/app/components/` for an existing one.
7. **Optional elements** (cookie banners, mobile-only buttons): `clickIfVisible(locator)` or `isVisibleWithin(locator)` from `@core/helpers`. Never an instant `isVisible()` check.
7a. **Pop-ups that can appear at any moment** (ads, newsletter or promo overlays): don't add checks inside tests. Register one `page.addLocatorHandler(<the pop-up's close button>, ...)` in `src/app/fixtures.ts`, so Playwright closes it whenever it shows up before an action. Close it with its own close button, never by clicking the ad.
8. **Tabs, dialogs, downloads, uploads**: helpers in `@core/helpers` (`openNewTab`, `acceptDialog`, `downloadFile`, `uploadFiles`).
9. Every page object is registered in `src/app/fixtures.ts` under a camelCase name ending in `Page`.

## Locators, best first

1. `getByRole('button', { name: 'Save' })`: what users and screen readers see
2. `getByLabel('Email')`: form fields
3. `getByPlaceholder(...)`, `getByText(...)`: visible text
4. `getByTestId('...')`: uses the attribute in `TEST_ID_ATTRIBUTE` (for example `data-testid`)
5. CSS (`page.locator('.price')`): last resort, and only with a comment saying why

Never: XPath, `nth-child` chains, auto-generated class names (`.css-1x2y3z`), or positions like `.nth(3)` when a name exists. Use `{ exact: true }` when a name is a substring of another one.

## Tests

```ts
// spec: specs/home.plan.md
import { test, expect } from '@app/fixtures';

test.describe('Search', () => {
  test('searching by product name shows matching results @smoke', async ({ homePage }) => {
    // 1. Open the home page
    await homePage.open();

    // 2. Search for "pliers"
    await homePage.search('pliers');

    // Expect: every result name contains "pliers"
    await expect
      .poll(
        async () => {
          const names = await homePage.productNames.allInnerTexts();
          return names.length > 0 && names.every((name) => /pliers/i.test(name));
        },
        { message: 'every result should match the search term' },
      )
      .toBe(true);
  });
});
```

Rules:

1. **One behavior per test.** The title is a sentence that says what should happen, followed by tags.
2. **Tests use page objects and fixtures, not raw locators.** If a test needs an element the page object doesn't have, add it to the page object first.
3. **A comment before each step**, copied from the plan, so a reader can match the code to the plan.
4. **Web-first assertions** (`await expect(locator).toBeVisible()`, `toHaveText`, `toHaveURL`). Use `expect.poll` when reading a list after an action. Add a message to important assertions.
5. **Independent tests.** No test depends on another one running first. Each creates its own data with a factory and registers cleanup with the `cleanup` fixture.
6. **Never:** `waitForTimeout`, `waitForLoadState('networkidle')`, `force: true`, `test.only`, `page.pause()`, `try/catch` around assertions, `if` statements that skip assertions.
7. **Dynamic data** (prices, dates, counts from a database): assert the shape (`/\$\d+\.\d{2}/`) or compare against data the test created itself. Never hard-code values that change.
8. **Tags at the end of the title.** See `test-strategy.md`.
9. **Logged-in tests** use the saved session: `test.use({ storageState: AUTH.user })` with `AUTH` from `@app/fixtures`.
10. **Every test names its plan scenario** in an annotation, so `npm run plan:check` can match tests to the plan:
    `test('title @regression', { annotation: { type: 'scenario', description: '2.3' } }, async ({ loginPage }) => { ... })`
11. **Possible bugs** (the app does something other than the plan says) are expected failures, not switched-off tests: add `{ type: 'possible bug', description: '...' }` to the annotations and `test.fail(true, 'Possible bug: ...')` as the first line. The test keeps running and goes red when the app is fixed.

## Test accounts

Tests need someone to log in as. There are two ways, chosen by the `TEST_ACCOUNT` setting (default `auto`):

| Way | How it works | Use it when |
|---|---|---|
| **Created** (preferred) | `src/app/accounts.ts` says how to sign up and delete an account on your site (API or sign-up form). Each run creates a throwaway account, logs in once, and deletes the account at the end | Visitors can sign up by themselves, and the environment isn't read-only |
| **From `.env`** | A fixed, dedicated test account in `USER_EMAIL` / `USER_PASSWORD` | Sign-up needs an email link, a CAPTCHA or an invite; production (`READ_ONLY=true`); an account that needs existing data |

`auto` picks "created" when `src/app/accounts.ts` can create accounts and `READ_ONLY` isn't `true`, otherwise "from `.env`". Force one with `TEST_ACCOUNT=created` or `TEST_ACCOUNT=env` in `.env`.

Created accounts mean nothing to maintain, nothing shared between people, and no lockouts from failed-login tests. Always use unique values and `@example.com` emails, and give `accounts` a `remove()` when the site can delete accounts.

**A test that needs its own account** (change password, delete account, a brand-new user with no history) asks for the `newAccount` fixture. It is created for that test only and deleted afterwards:

```ts
test('a new customer has no orders @regression', { annotation: { type: 'scenario', description: '3.1' } }, async ({ newAccount, loginPage }) => {
  await loginPage.open();
  await loginPage.logIn(newAccount.email, newAccount.password);
  ...
});
```

## Logging in once

When the app needs a login, the page-explorer agent creates (after exploring the login page):

- `tests/auth.setup.ts`: gets the account (`testAccount()`: created, or from `.env`), logs in through the login page object and saves the session to `.auth/user.json` (ignored by git). It runs before all browser tests.
- `tests/auth.teardown.ts`: runs after all tests and deletes the created account.
- `tests/seed.logged-in.spec.ts`: the starting point for agents exploring pages behind login. It opens the page a user lands on after logging in.

Tests that check the login form itself do **not** use the saved session. If there is no account at all, the setup is skipped and `npm run plan:check -- <page> --run` says so.

## When a test fails

Every failed test gets a `browser-log.txt` in its folder under `reports/test-results/` (and in the HTML and Allure reports): JavaScript errors, failed requests and console errors from that run. Read it before changing anything. Turn it off with `BROWSER_LOG=off`, or keep it for passing tests too with `BROWSER_LOG=always`.

## Temporary probe tests

When an agent needs a quick experiment (does a reload change anything?), it writes it in `tests/.scratch/` and runs it with `PROBES=1 npx playwright test tests/.scratch/<file>`. That folder is ignored by git and by normal runs, and `npm run clean` empties it.

## Before calling something done

```bash
npm run typecheck                                       # TypeScript is happy
npm run lint                                            # no flaky patterns
npm run test:<page> -- --project=desktop-chrome
npm run test:<page> -- --project=mobile-chrome
```
