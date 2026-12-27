# Commands

All commands live in `package.json`, grouped into the same sections as below. Each section starts with a `// ----` line that explains it. `npm run` lists them all.

**1. Get started**

| Command | What it does |
|---|---|
| `npm run setup` | Connects the framework to your website |
| `npm run doctor` | Checks Node, browsers, settings and that your site is reachable |
| `npm run next` | Tells you what to do next |

**2. Run tests**

| Command | What it does |
|---|---|
| `npm test` | Every test on every browser and device |
| `npm run test:smoke` | Quick check: only `@smoke` tests (desktop Chrome + API) |
| `npm run test:chrome` | Desktop Chrome only (fastest full run) |
| `npm run test:desktop` | Chrome, Firefox and Safari (WebKit) on desktop |
| `npm run test:mobile` | Emulated Android phone, iPhone and iPad |
| `npm run test:branded` | Real installed Edge and Chrome (opt-in, see `env/dev.env`) |

**3. Run one kind of test**

| Command | What it does |
|---|---|
| `npm run test:a11y` | Accessibility (WCAG) checks only |
| `npm run test:api` | API tests only: files ending in `.api.spec.ts`, no browser |
| `npm run test:db` | Database checks only: files ending in `.db.spec.ts`. Skipped unless `DB_CLIENT` is set |

**4. Your pages**

| Command | What it does |
|---|---|
| `npm run test:<page>` | Tests for one page, for example `npm run test:login`. The AI agents add one per page |

**5. Watch, debug, record**

| Command | What it does |
|---|---|
| `npm run test:ui` | Playwright's visual test runner: click to run, watch each step |
| `npm run test:headed` | Runs with the browser window visible |
| `npm run test:debug` | Steps through a test with the Playwright inspector |
| `npm run record` | Records your clicks on your site; `/from-recording` then turns them into project code |

**6. Reports**

| Command | What it does |
|---|---|
| `npm run report` | Opens the HTML report from the last run |
| `npm run report:allure` | Opens the Allure report (`reports/allure-report.html`) |
| `npm run load -- <profile>` | Load test with k6: `smoke` (safe anywhere), `load`, `stress`, `spike`, `soak` (need permission). See [docs/load-testing.md](load-testing.md) |
| `npm run load:install` | Downloads k6 into `tools/k6/` |
| `npm run lighthouse` | Speed, accessibility, SEO and best-practice scores for key pages |

**7. AI agents**

| Command | What it does |
|---|---|
| `npm run agents:build` | Rebuilds the agent files for Claude Code and Copilot from `ai/` |
| `npm run agents:check` | Checks the agents only use tools your Playwright version has |
| `npm run page-script -- <page>` | Adds `test:<page>` for a page you built by hand |
| `npm run plan:check -- <page>` | Checks that every scenario in the page's plan has a test (`--run` also runs them, `--update-index` sets the page's Status) |

**8. Demo** (the built-in Toolshop example in `examples/toolshop`)

| Command | What it does |
|---|---|
| `npm run demo` | Demo tests on desktop Chrome, a phone and the API |
| `npm run demo:all` | Demo tests on every browser and device |

**9. Other tools**

| Command | What it does |
|---|---|
| `npm run links` | Finds broken links and images (`-- /path` for one page, `-- --crawl` for the whole site) |
| `npm run clean` | Deletes old reports and test results |

**10. Code quality**

| Command | What it does |
|---|---|
| `npm run check` | Type-check, lint, format check and agent check (CI runs it) |
| `npm run lint:fix` | Fixes lint and formatting problems |
| `npm run test:framework` | Self-tests for the framework's own helpers |

**11. Automatic**: `prepare`, `postinstall`, `bootstrap` and `preflight` run on their own (after `npm install`, on folder open, before each test command). You never need to call them.

Switch environments with `TEST_ENV`, for example `TEST_ENV=staging npm test`. See [Environments](../README.md#environments).

