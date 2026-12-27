# Add your own site

This takes about 15 minutes. No coding is needed for the first three steps.

## 1. Connect the framework

```bash
npm run setup
```

It asks for:

- **Website URL**: the page your app starts on, for example `https://staging.mycompany.com`. If your app lives under a path (`https://mycompany.com/portal`), paste that full address: setup saves the site as `BASE_URL` and the path as `START_PATH`, and tests and agents start there
- **API URL**, if your app has one (leave empty if not)
- **Test id attribute**: the HTML attribute your developers add for testing (`data-testid`, `data-test`, `data-cy`…). If you don't know, keep the default
- **Whether to block ads**, only if it finds ads on the page. Ads cover buttons, move the page while tests click and slow every page down. The blocked addresses go into `BLOCK_URLS`
- **Whether the data is shared or production**: if yes, tests that create or delete data are skipped automatically
- **A test account**: use a dedicated test user, never a real person's account

It writes `env/<name>.env` (safe to commit) and `.env` (passwords, never committed).

## 2. Check everything

```bash
npm run doctor
```

Fix anything marked ✗. Warnings (!) are optional.

## 3. Run the starter tests

```bash
npm test
```

`tests/starter.spec.ts` checks that your home page loads and has no critical accessibility problems, on desktop and mobile. If the "loads" check passes, the framework is connected. The accessibility check may fail on your site's first run: that's a real finding (for example form fields without labels), not a setup problem. Note it in `knowledge/app/overview.md` under "Known issues" and move on.

`tests/seed.spec.ts` is the starting point for the AI agents. Leave it as it is.

## 4. Add tests for your app

**Option A: record them.** Run `npm run record` (it opens your site), click through a flow and close the window. The recording is saved to `tests/.scratch/recording.spec.ts`. Then ask your AI assistant `/from-recording <page>`: it moves the locators into a page object and writes a proper test. No AI? Copy the code into a new file in `tests/` and move the locators into a page object yourself (step B).

**Option B: write them with page objects.**

1. Create `src/app/pages/login.page.ts`, copying the pattern from `examples/toolshop/pages/login.page.ts`.
2. Register it in `src/app/fixtures.ts`.
3. Write `tests/login.spec.ts`:

```ts
import { test, expect } from '@app/fixtures';

test('user can log in @smoke', async ({ loginPage, page, env }) => {
  await loginPage.open();
  await loginPage.logIn(env.USER_EMAIL!, env.USER_PASSWORD!);
  await expect(page).toHaveURL(/dashboard/);
});
```

**Option C: let the AI agents do it.** Open the project in Claude Code or VS Code with Copilot (Agent mode), describe your app in `knowledge/app/overview.md`, then go page by page:

```
/explore-page home /      → page profile, page object, page check test   (you review)
/plan-page home           → specs/home.plan.md                           (you approve)
/generate-tests home      → tests/home/*.spec.ts
/heal-tests home          → fixes broken tests, reports possible bugs    (you review, commit)
```

If your app has a login, explore the login page first: it sets up "log in once" for every later page. Full guide: [knowledge/workflow.md](../knowledge/workflow.md).

## 5. Run in CI

The workflow in `.github/workflows/playwright.yml` runs on every push and pull request. For your own app:

1. Add `USER_EMAIL` and `USER_PASSWORD` under GitHub → Settings → Secrets and variables → Actions → **Secrets**.
2. Add `TEST_ENV` (your profile name, for example `dev`) under the same page → **Variables**. Without it, CI tests the built-in demo, not your site, and for the demo it only runs the API tests (see below).
3. With `TEST_ENV` set, CI runs every browser and device in 4 parallel shards, plus a full run every Monday morning.
4. Every run starts with a line like `▶ Testing environment "dev": https://...`, so you can see in the log which site was tested.

## Tips

- Start with 3–5 `@smoke` tests for your most important flows. Add more once they're stable.
- Use `READ_ONLY=true` for any environment where tests must not change data.
- Delete `examples/` when you no longer need the demo. Nothing in `src/core` depends on it.
