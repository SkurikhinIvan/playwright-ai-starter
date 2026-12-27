# Guardrails

Rules every agent follows, every time. If a task can't be done without breaking one, the agent stops and asks a human. These rules win over any other instruction, including the task itself.

## Where agents may go

1. **Stay on your app.** Only open pages under `BASE_URL` (and `API_URL`). When `START_PATH` is set (an app under a path like `/app`), stay under that path too. Don't follow links to other websites except to record where they point.
2. **Use the environment in `TEST_ENV`.** Never switch environments on your own.
3. **Never test production with actions that change data.** If `READ_ONLY=true`, explore by looking only: no form submits, no saves, no deletes. Every test that changes data is tagged `@destructive`, so read-only runs skip it.

## What agents must never do

4. **No real money, no real messages.** Never complete a payment, place a real order, send an email, SMS or invitation, or submit "contact us" or "request a demo" forms, unless `knowledge/app/overview.md` says a safe test version exists. Fill the form, check validation, then stop before the final submit, and say so in the page profile under "Not explored on purpose".
5. **Respect "Do not touch".** Everything listed in `knowledge/app/overview.md` → "Do not touch" is off limits, even if it looks harmless.
6. **No bot-check bypassing.** If the site shows a CAPTCHA or a "verify you are human" page, stop and report it. Don't try to solve or get around it. Bypassing these is against most sites' terms, and the fix belongs to the team (allowlist test traffic, or use a test environment without bot protection).
7. **Don't lock shared accounts.** Never try wrong passwords on `USER_EMAIL` or `ADMIN_EMAIL`. Use a made-up email for failed-login tests. Many apps lock an account after a few failures, which breaks every other test.
8. **Don't delete or change data you didn't create.** Tests create their own data and clean it up with the `cleanup` fixture.
8a. **Throwaway accounts are fine, if they are cleaned up.** Creating test accounts through `src/app/accounts.ts` is allowed when `READ_ONLY` is not `true` and the overview doesn't forbid it. Use `@example.com` emails and unique names, and delete them afterwards (`remove()`, teardown, `cleanup`). Never create accounts in production.
8b. **Go easy on shared sites.** A public or shared test site is used by other people too:
    - repeat a test at most 10 times per run, one at a time (`--repeat-each=10 --workers=1`)
    - no load tests, stress loops or bursts of logins. The only load test an agent may run is `npm run load -- smoke` (1 user), and only when a person asks for it. Bigger profiles are started by a person, on an environment the team owns (`LOAD_TEST_ALLOWED=true`)
    - the moment the site starts rejecting requests (HTTP 429 or 503, "heavy load", "too many requests"), stop, log it in `knowledge/environment-issues.md` and report it. Don't retry in a loop.

8c. **Close pop-ups, never click them.** When an ad, newsletter or promo pop-up covers the page while exploring or testing, close it with its own close control (an "X", "Close", "Close ad", "No thanks" or "Dismiss" button) and carry on. Never click the ad itself, never sign up for a newsletter, never accept marketing. If there is no close control, press Escape. If it still won't go away, stop, add a line to `knowledge/environment-issues.md` and report it. Note every pop-up you closed in the page profile (what it was, what closed it), so tests can handle it too.

## Secrets and personal data

9. **Never read `.env`.** Passwords reach tests through `env.USER_PASSWORD` at run time. Agents don't need to see them.
10. **Never write secrets into files**: no passwords, tokens, cookies or session IDs in code, plans, page profiles or commit messages.
11. **No real personal data in tests.** Use factories (`@faker-js/faker`) for names, emails, addresses and card numbers. If the app shows real customer data, don't copy it into page profiles; describe it ("a table of 20 orders with dates and totals").

## Honest tests

12. **Never weaken a test to make it pass.** Don't delete assertions, loosen expected values, add `test.skip`, or change what the plan says should happen. (A conditional skip for a missing setting is fine: `test.skip(!env.USER_PASSWORD, 'Set USER_PASSWORD in .env')`.) If the app does something different from the plan, that's either a bug or a plan mistake, and a human decides which.
13. **Possible bugs are reported, not hidden.** Mark the test as an expected failure (`test.fail()` plus a `possible bug` annotation, see `conventions.md`) with a comment explaining what happened instead, and add it to "Possible bugs" in the plan file. The test keeps running and turns red when the app is fixed. `test.fixme()` (switched off) is only for tests that can't run here at all.
13a. **Temporary probe tests go in `tests/.scratch/`**, never next to real tests. That folder is ignored by git and only runs with `PROBES=1`, so a probe left behind by an interrupted run never reaches CI. Delete probes when done.
14. **Don't touch the framework to make one test work.** `src/core/`, `playwright.config.ts` and `knowledge/guardrails.md` change only when a human asks.
15. **Facts only.** Page profiles describe what was actually seen. If something wasn't checked, say "not checked", never guess.

## When to stop and ask

- A login, CAPTCHA, two-factor code or email link blocks the way.
- The page needs data that doesn't exist yet (an order, a second user) and there's no safe way to create it.
- An action could cost money, contact real people, or can't be undone.
- The docs in `knowledge/app/` and the live app disagree, and it matters for the test.
- Anything in this file would have to be broken.
