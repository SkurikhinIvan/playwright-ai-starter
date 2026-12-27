# Troubleshooting

Start with `npm run doctor`. It catches most setup problems and says what to do.

## "Your settings for the ... environment have problems"

A required setting is missing or wrong. The message lists each one. Edit `env/<name>.env` (URLs) or `.env` (passwords), then run `npm run doctor`.

## "Unknown environment"

`TEST_ENV` points to a profile that doesn't exist. Check the spelling, or run `npm run setup` to create it.

## "Executable doesn't exist" / browser not found

Browsers download automatically during `npm install`. If that failed (for example on a slow or restricted network), run `npx playwright install --with-deps`, or simply `./setup.sh` again.

## Tests are skipped

Open the report and read the skip reason. Common ones:

- `API_URL is not set`: add it to your env profile, or ignore if your app has no API.
- `USER_EMAIL / USER_PASSWORD not set`: add a test account to `.env`.
- `Database not configured`: expected unless you set `DB_CLIENT` and `DB_*`.
- `@destructive` tests are skipped when `READ_ONLY=true`. That's on purpose.

## Login suddenly fails everywhere

The test account may be **locked** after too many failed logins. Unlock it (or ask an admin), and make sure no test uses a shared account for wrong-password checks. See rule 8 in [writing-tests.md](writing-tests.md#rules).

## "Verify you are human" / blocked by bot protection

Some sites (including the public Toolshop demo) use Cloudflare or similar bot protection. Automated browsers sometimes get a "verify you are human" page instead of the site, and the test times out. The report marks these tests **blocked by bot protection**.

This is not a bug in your app or your test, and the framework does not try to get around it. Options:

- **Your own app:** ask your team to allowlist test traffic (CI IP addresses or a header) on test environments, or test a staging copy without bot protection.
- **The demo:** wait a while and run it again. The check usually goes away by itself. On GitHub's servers it doesn't, which is why CI runs only the demo's API tests.

`npm run doctor` warns when a site answers with a bot check.

## Ads cover buttons or move the page

Ads load late, push content down, and sometimes sit on top of the button a test wants to click. Block them in the test browser with `BLOCK_URLS` in `env/<name>.env` (setup offers this when it finds Google ads):

```
BLOCK_URLS=googlesyndication.com,doubleclick.net,adservice.google.com
```

Each entry blocks that host and its subdomains (or, with a `/`, any address containing it). The AI agents' browser uses the same setting. Never use it to get around a CAPTCHA or bot check.

## Timeout: waiting for locator

The element wasn't found or wasn't visible in time.

1. Open the trace from the HTML report and look at the page at that step.
2. On mobile, the element may be behind a menu or "Filters" button. Open it in the page object first.
3. If the page changed, update the locator in the page object. Use `npm run test:ui` → "Pick locator" to get a good one.

## A test is flaky

It's listed in `reports/flaky/flaky-tests.md`. Usual causes:

| Cause | Fix |
|---|---|
| Missing `await` | Lint catches this. Run `npm run lint` |
| Reading results before the page updates | Use web-first assertions or `expect.poll`, not `allInnerTexts()` right after a click |
| Fixed waits (`waitForTimeout`) | Replace with an assertion on what you're waiting for |
| Shared test data | Create data per test with a factory |
| Order-dependent tests | Make each test set up what it needs |

Run one test many times to confirm a fix:

```bash
npx playwright test tests/login.spec.ts --repeat-each=10
```

## Allure report won't open

Allure 3 runs on Node.js (no Java needed). Make sure you have run tests first, so `reports/allure-results` exists, and that Node is 22.18 or newer (`npm run doctor`). To turn Allure off, set `ALLURE_ENABLED=false`.

## Lighthouse fails to start

It uses Playwright's Chromium. Run `npx playwright install chromium`. Behind a corporate proxy, make sure `HTTPS_PROXY` is set.

## Screenshots differ between my machine and CI

Fonts and rendering differ across operating systems. Create the reference screenshots (`toHaveScreenshot`) on the same system that compares them, usually CI, which runs in the official Playwright Docker image (`mcr.microsoft.com/playwright`).
