# Writing tests

## The shape of a good test

```ts
import { test, expect } from '@app/fixtures';

test('search shows only matching products @smoke', async ({ homePage }) => {
  await homePage.open();             // page objects do the clicking
  await homePage.search('pliers');

  // the test owns the assertion, with a message a human can read
  await expect(homePage.productNames.first(), 'first result should match').toContainText('Pliers');
});
```

## Rules

1. **One behavior per test**, named as a sentence: "wrong password shows an error".
2. **Tests are independent.** No test relies on another test running first. Each creates its own data.
3. **Locators, best first:** `getByRole` → `getByLabel` → `getByText` → `getByTestId` → CSS (last resort). Never XPath.
4. **Web-first assertions:** `await expect(locator).toBeVisible()` retries automatically. Never use `waitForTimeout`.
5. **Page objects hold locators and actions; tests hold assertions.**
6. **Wrap page-object actions in `step()`** so reports read like plain English.
7. **Add a message to important assertions**, for example `expect(total, 'cart total should be 2 × price')`.
8. **Never use shared accounts for failed-login tests.** Many apps lock an account after a few failures, which breaks everyone else's tests. Use a made-up email or the test's own throwaway user.

## Tags

Add tags at the end of the test title:

| Tag | Meaning |
|---|---|
| `@smoke` | Critical path; runs on every pull request (`npm run test:smoke`) |
| `@regression` | Broader coverage; runs nightly |
| `@mobile` / `@desktop` | Only runs on that kind of device |
| `@a11y` | Accessibility check |
| `@api` | API test |
| `@db` | Needs database access |
| `@destructive` | Creates, changes or deletes data. Skipped when `READ_ONLY=true` |

## Test data

Use factories, not hard-coded values. See `examples/toolshop/data/customer.factory.ts`:

```ts
test('new customer can log in', async ({ newCustomer }) => {
  // newCustomer was created via the API for this test only,
  // and is deleted automatically afterwards, even if the test fails.
});
```

To clean up anything you create yourself:

```ts
cleanup.add('Delete order 123', () => api.call(endpoints.deleteOrder, { params: { id: '123' } }));
```

## API tests

Describe each endpoint once (see `examples/toolshop/api/endpoints.ts`), then call it from any test:

```ts
const product = await api.call(endpoints.getProduct, { params: { id } }); // checked against the Zod schema
const response = await api.send(endpoints.getProduct, { params: { id: 'nope' } }); // raw response, for negative tests
expect(response.status()).toBe(404);
```

API test files end in `.api.spec.ts` and run once, without a browser.

## Accessibility

```ts
await expectNoA11yViolations(page);                                  // fails on serious + critical
await expectNoA11yViolations(page, { failOn: 'critical' });          // stricter or looser
await expectNoA11yViolations(page, { exclude: ['#chat-widget'] });   // skip third-party widgets
await expectNoA11yViolations(page, {
  knownIssues: { 'color-contrast': 'Ticket UX-123, fix planned for Q3' }, // tracked, still catches new issues
});
```

## Structure checks (ARIA snapshots)

```ts
await expect(page.getByRole('navigation')).toMatchAriaSnapshot(`
  - link "Home"
  - link "Pricing"
`);
```

These check roles and labels, not CSS, so they survive redesigns. Generate one quickly in UI mode (`npm run test:ui`) with the "Pick locator" tool.

## Database checks

Turn the database layer on in `env/<name>.env` with `DB_CLIENT` (`mysql` for MySQL and MariaDB, `postgres`, or `mssql` for SQL Server and Azure SQL) and the `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME` settings (`DB_PASSWORD` goes in `.env`). Install the matching driver once: `npm install --save-dev mysql2`, `pg` or `mssql`. `npm run doctor` checks the connection.

Placeholders depend on the database: `?` (MySQL), `$1` (PostgreSQL), `@p1` (SQL Server).

Files ending in `.db.spec.ts` run without a browser and are skipped unless a database is configured:

```ts
test('order is saved @db', async ({ db, newCustomer }) => {
  const row = await db.queryOne('SELECT email FROM users WHERE id = ?', [newCustomer.id]);
  expect(row?.email).toBe(newCustomer.email);
});
```

Database tests should **read** to verify. Creating and deleting data belongs in factories and cleanup.

## Imports

Use the short paths instead of long relative ones:

```ts
import { test, expect } from '@app/fixtures';          // your app's fixtures
import { expectNoA11yViolations } from '@core/a11y/a11y';
import { openNewTab, acceptDialog } from '@core/helpers';
```

`@core/*` is the framework, `@app/*` is your app, `@toolshop/*` is the demo.

## Helpers for the tricky parts

All in `@core/helpers`. Each one is covered by a self-test (`npm run test:framework`).

**Something that MAY appear** (cookie banner, promo popup, collapsed mobile menu):

```ts
if (await isVisibleWithin(page.getByText('Special offer'), 2_000)) { /* ... */ }
await clickIfVisible(page.getByRole('button', { name: 'Accept cookies' }));
```

For something that MUST appear, use an assertion: `await expect(locator).toBeVisible()`.

**New tab or popup:**

```ts
const docs = await openNewTab(page, () => page.getByRole('link', { name: 'Docs' }).click());
await expect(docs).toHaveTitle(/Documentation/);
```

**Browser dialogs** (alert, confirm, prompt):

```ts
const message = await acceptDialog(page, () => deleteButton.click());
expect(message).toBe('Delete this booking?');
await dismissDialog(page, () => deleteButton.click());                          // Cancel
await acceptDialog(page, () => renameButton.click(), { promptText: 'Sea View' }); // type into a prompt
```

**Downloads and uploads:**

```ts
const file = await downloadFile(page, () => page.getByRole('link', { name: 'Invoice' }).click());
expect(file.name).toMatch(/invoice/);

await uploadFiles(page.getByLabel('Attachment'), 'test-data/files/receipt.pdf');
await uploadFileContent(page.getByLabel('Attachment'), 'notes.txt', 'Hello'); // no file on disk needed
```

## Testing a local build

Set `WEB_SERVER_COMMAND` in your env profile (for example `npm run start --prefix ../my-app`) and `WEB_SERVER_URL`. Playwright starts the app, waits until the URL responds, runs the tests and stops it. If the app is already running, it is reused.
