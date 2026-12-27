# Reports

Every run produces these, all under `reports/` (ignored by git):

| Report | Open with | Best for |
|---|---|---|
| **HTML report** | `npm run report` | Quick look after a run: steps, errors, screenshots, video, trace |
| **Allure report** | `reports/allure-report.html`: one file, built after every run. Double-click it, or `npm run report:allure` | Trends over time, failure categories, environment info, sharing with a team |
| **Flaky-test log** | `reports/flaky/flaky-tests.md` | Tests that failed first and passed on retry |
| **Lighthouse** | `npm run lighthouse` | Page performance, accessibility, SEO and best-practice scores |
| **Load test** | `npm run load -- smoke` | How the site holds up under many users, with an HTML report (see [load-testing.md](load-testing.md)) |

## Debugging a failure

For failed tests only, the framework keeps:

- a **screenshot** of the moment it failed
- a **video** of the whole test
- a **trace**: a step-by-step recording you can replay, with the page, network calls and console logs at every step

Open the HTML report, click the failed test, then click the trace. Or run:

```bash
npx playwright show-trace reports/test-results/<test-folder>/trace.zip
```

## Allure

Allure results are saved on every run (turn off with `ALLURE_ENABLED=false`).

- After every local run, the report is built automatically as **one self-contained file**, `reports/allure-report.html`, and **opens in your browser**. You can also double-click it later (no server needed) or attach it to a ticket or email.
- Don't want a new browser tab after every run (for example when running single tests from VS Code)? Add `ALLURE_AUTO_OPEN=false` to your `.env`. It never opens on CI, with `--list`, or in UI mode.
- `npm run report:allure` opens that file. History is kept between runs (`reports/allure-history.jsonl`), so trend charts fill in over time.
- Failures are grouped into categories: assertion failures (possible product bugs), timeouts (slow app or bad locator), and flaky tests.
- The Environment panel shows which environment, URLs, Node version and OS the run used.

## Flaky tests

On CI, failed tests are retried up to 2 times. A test that passes on a retry is **flaky**:

- it's listed in `reports/flaky/flaky-tests.md` with its first error
- with `FAIL_ON_FLAKY=true` (the default), the CI run still fails, so flaky tests get fixed instead of ignored

Common causes and fixes are in [troubleshooting.md](troubleshooting.md#a-test-is-flaky).

## Lighthouse

```bash
npm run lighthouse                    # pages from LIGHTHOUSE_PATHS, mobile settings
npm run lighthouse -- --desktop       # desktop settings
npm run lighthouse -- /pricing /blog  # specific pages
npm run lighthouse -- --strict        # fail if any score is below budget (for CI)
```

You get a summary in the terminal:

```
https://practicesoftwaretesting.com/contact
  ✓ performance      59  (budget 50)
  ✓ accessibility    98  (budget 80)
  ✓ best-practices   96  (budget 80)
  ✓ seo              92  (budget 80)
    Largest Contentful Paint   3.2 s
    Cumulative Layout Shift    0.443
    ...
```

plus a full Lighthouse HTML report per page in `reports/lighthouse/`. Budgets are set per environment with `LH_MIN_PERFORMANCE`, `LH_MIN_ACCESSIBILITY`, `LH_MIN_BEST_PRACTICES` and `LH_MIN_SEO`.

Lighthouse scores vary from run to run (network, CPU). Treat a single low score as a signal to look, and use `--strict` in CI only with budgets that leave some room.

## CI

For your own site (`TEST_ENV` set as a repository variable), the GitHub Actions workflow runs the suite in 4 parallel shards, then merges them into **one** HTML report and **one** Allure report, both downloadable from the run's Artifacts section.

For the built-in demo, CI runs only the lint and type checks, the framework self-tests and the demo's API tests. The demo site shows GitHub's servers a "verify you are human" check, so its browser tests run on your own computer (`npm run demo`).
