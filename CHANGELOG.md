# Changelog

## 0.4.2

- **Playwright 1.66.1**: the npm package, the CI Docker image and the dev container move together. `npm run agents:check` confirms every Playwright MCP tool the agents use still exists
- **GitHub Actions**: `actions/upload-artifact` v7 and `actions/download-artifact` v8. The demo's API test job now uploads its results too, so every CI run merges them into a downloadable HTML report and Allure report (and the artifact actions are exercised on every run)
- **Demo cart test**: picks a product that is in stock today, through the API, instead of always "Combination Pliers". The public demo had marked that product out of stock, which made the test fail
- **Dependabot**: at most 3 pull requests a month: Playwright (update by hand with the CI image), all other npm packages together, all GitHub Actions together

## 0.4.1

- **CI for the demo**: the demo site (Toolshop) answers GitHub's servers with a Cloudflare "verify you are human" check, so its browser tests failed on every run. For the demo, CI now runs the checks, the framework self-tests and the demo's API tests. With `TEST_ENV` set to your own site, CI runs every browser and device in 4 shards as before. The demo's browser tests still run locally with `npm run demo`
- The scheduled full run is now weekly (Monday mornings) instead of every weekday

## 0.4.0

- **Apps under a path**: paste the full address of your app in `npm run setup` (for example `https://example.com/portal`). It saves `BASE_URL` plus `START_PATH=/portal`; the seed test, starter tests, doctor, `npm run links` and `npm run record` start there, and the agents stay under it
- **Block ads in the test browser**: `BLOCK_URLS` (comma-separated hosts or address parts) is applied to every browser context, including the AI agents' browser. Setup offers it when it finds Google ads on your page. Blocked requests are left out of `browser-log.txt`. Self-tests in `src/core/__tests__/block-urls.spec.ts`
- **Pop-ups**: agents close ad and promo pop-ups with their own close button and never click the ad (`knowledge/guardrails.md` 8c); tests handle them with one `page.addLocatorHandler` in `src/app/fixtures.ts` (`knowledge/conventions.md` 7a)
- **Showcase**: `showcase/notes-app-login/` holds everything the agents wrote for the Notes App login page (page profile, page object, approved plan, tests, throwaway accounts), unchanged. It's left out of the downloadable zip (`.gitattributes`) and out of lint and type checks
- **Release zip**: pushing a tag like `v0.4.0` builds a clean `playwright-ai-starter.zip` and attaches it to a GitHub release (`.github/workflows/release.yml`)
- Browser log: Safari's wording for blocked ads ("Blocked by Web Inspector") is left out too
- Tried end to end against the Expand Testing Notes App (practice.expandtesting.com/notes/app): setup, doctor, seed and starter tests pass with ads blocked

## 0.3.0

Ideas borrowed from the k0lmena framework, rebuilt to fit this project's rules.

- **Browser log on failure**: every failed test gets `browser-log.txt` (JavaScript errors, failed requests, console errors, crashes), attached to the HTML and Allure reports. The healer and the recording converter read it first. `BROWSER_LOG=on-failure|always|off`
- **Broken link check**: `npm run links` (one page), `-- /path`, `-- --crawl [--max-pages N]`, `-- --internal-only`. Opens pages in a real browser, so links drawn by JavaScript count. One page at a time, at most 4 checks at once, each address once, stops when the site refuses requests. Report in `reports/links/`
- **Recording to code**: `npm run record` opens your site (logged in with `--logged-in`) and saves to `tests/.scratch/recording.spec.ts`; the new `/from-recording <page> [title]` command (recording-converter agent) turns it into page-object methods, a plan scenario and a test
- **Browser settings**: `SLOWMO`, `LOCALE` and `TIMEZONE` in `env/<name>.env`, checked when the run starts
- **Load testing with k6**: `npm run load -- smoke|load|stress|spike|soak`, default visitor flow in `load/site.ts` (`LOAD_PATHS`), your own flows in `load/journeys/`, pass/fail limits (`LOAD_P95_MS`, `LOAD_MAX_ERROR_RATE`), a hard user cap (`LOAD_MAX_VUS`), early stop when requests fail, a plain-words verdict and k6's HTML report in `reports/load/`. Only smoke runs without `LOAD_TEST_ALLOWED=true`; never bigger than smoke on read-only environments or from AI agents. `npm run load:install` downloads a checksum-verified k6 into `tools/k6/` (`./setup.sh --with-k6`). Guide: `docs/load-testing.md`
- **README rewritten**: what the framework does and why to use it, up front; the everyday commands only. The full command list moved to `docs/commands.md`
- **Cleanup**:
  - removed `docker-compose.yml` / `npm run test:docker` (never needed: setup installs everything, CI already uses the Playwright image) and `npm run demo:local` / `env/demo-local.env`
  - removed the Postman generator (`npm run postman`, `postman/`): it only knew the demo API and nothing else used it. Endpoint definitions lost their Postman-only fields (`group`, `example*`)
  - removed `ai/files/`: the MCP and editor settings live only in their normal places now
  - new `editors` setting in `ai/agents.config.ts`: build agent files only for Claude Code, only for Copilot, or both
  - moved `money.ts` (US prices, demo only) to `examples/toolshop/utils/`, the made-up credentials helper to `@core/data/credentials`, and the framework self-test config to `src/core/__tests__/playwright.config.ts`
  - database drivers are no longer installed for everyone: `npm install --save-dev mysql2 | pg | mssql` when you need one. New SQL Server adapter (`DB_CLIENT=mssql`)
  - fixed: `npm run setup` with the suggested name "dev" stopped at "already exists" because of the example profile; example profiles are now replaced without asking
- The shell zip no longer includes an old `reports/` folder

## 0.2.0 (unreleased)

AI layer: tests built page by page by AI agents, with a human review after each step.

- `AGENTS.md` as the single source of AI rules; `CLAUDE.md` and Copilot instructions point to it
- `knowledge/` folder: app overview template, app docs slot, page profiles and page index (the test backlog), conventions, guardrails, test strategy, review checklist, workflow guide
- Four agents built on Playwright Test Agents: page-explorer (page profile, page object, fixture, page check test; also maps the site), test-planner (plans with a draft → approved gate), test-generator (tests that use page objects, fixtures and tags), test-healer (fixes tests without weakening them; reports possible bugs in the plan)
- Slash commands for Claude Code and prompts for VS Code Copilot: `/map-site`, `/explore-page`, `/plan-page`, `/generate-tests`, `/heal-tests`
- One source in `ai/`, built with `npm run agents:build`; `npm run agents:check` (part of `npm run check`) fails when the generated files are stale or an agent uses a Playwright MCP tool the installed version doesn't have
- Playwright MCP server config for Claude Code (`.mcp.json`) and VS Code (`.vscode/mcp.json`); Claude Code settings that allow the MCP server and test commands and block reading `.env`
- Agent seed (`tests/seed.spec.ts`) waits until the app has rendered; starter checks moved to `tests/starter.spec.ts`; `AUTH` path for "log in once" in `src/app/fixtures.ts`
- Copilot coding agent setup workflow
- Guided start: on a new computer, opening the folder in VS Code runs the full setup; setup ends with a "What to do next" list (`npm run next`), and `/what-next` tells you the next agent command
- Setup with nvm sets Node 22 as the default for new terminals
- Test accounts on the fly: `src/app/accounts.ts` says how to create and delete an account; `tests/auth.setup.ts` creates a throwaway account per run and `tests/auth.teardown.ts` deletes it (`TEST_ACCOUNT=auto|created|env`); `newAccount` fixture for tests that need their own account
- `npm run setup`: suggests the test id attribute it finds on the site, asks whether visitors can sign up, hides the password, keeps other lines in `.env`, asks before replacing a profile, offers `git init`
- `npm run doctor`: checks the test id attribute against the site, says which test account will be used, and whether the folder is a Git repository
- Allure no longer builds or opens a report when an AI agent runs the tests (or the output isn't a terminal); `npm run report:allure` builds it on demand
- `plan:check --repeat <n>` (at most 10, one at a time) and a warning when "log in once" was skipped
- Healer keeps the plan in sync with changed tests (`## Changes after review`), logs environment problems in `knowledge/environment-issues.md`, writes observations and answers to open questions where they belong, and puts probe tests in `tests/.scratch/` (`PROBES=1`)
- Guardrails: limits for repeating tests on shared sites; throwaway accounts allowed when cleaned up
- `npm run clean` also removes `.playwright-mcp/` and `tests/.scratch/`
- `npm run plan:check -- <page>`: matches plan scenarios to tests (by a `scenario` annotation), checks the plan's shape, counts possible bugs and computes the page's Status; `--run` and `--update-index` options
- `/generate-tests` runs one generator per suite but checks and runs the page once at the end, so a page can't turn green early
- Possible bugs are expected failures (`test.fail` + `possible bug` annotation) instead of `test.fixme`, so they turn red when the app is fixed
- Claude Code commands use named arguments (`$page`); numbered ones were shifted by one
- CI uses the `TEST_ENV` repository variable; Docker uses `TEST_ENV` from `.env`; every run prints which environment it tests
- `.env` secrets only apply to the environment named in its `TEST_ENV`, so `npm run demo` no longer sends your site's login to the demo
- Empty environment variables (missing CI secrets) no longer hide values from the env file
- Preflight only checks the browsers a command needs (`--browsers=`), so API, Postman and report commands work without browsers
- `package.json` scripts are grouped into commented sections
- One npm script per page (`npm run test:<page>`), added by the agents through `npm run page-script -- <page>`

## 0.1.0 (unreleased)

First version.

- Core framework: environment profiles with Zod validation, fixtures, typed API client, cleanup registry, optional database layer (MySQL/MariaDB, PostgreSQL)
- Browser projects: desktop Chrome, Firefox, Safari (WebKit); emulated Pixel 7, iPhone 15, iPad Pro 11; API-only project
- Toolshop demo suite: UI, API, accessibility, mobile and database tests
- Reports: HTML, Allure (with history), flaky-test log, Lighthouse audits with budgets
- Postman collection generator
- Tooling: ESLint (flaky-test rules), Prettier, Husky hooks, `doctor` and `setup` scripts
- CI: GitHub Actions with lint/type-check, 4 shards, merged HTML and Allure reports
- Docker and dev container setup
- One-command setup: `setup.sh` / `setup.ps1`, automatic browser download after `npm install`, VS Code setup check on folder open and one-click tasks
- Allure 3 (Node.js only): no Java required; single-file report built and opened after every run (`reports/allure-report.html`, turn off with `ALLURE_AUTO_OPEN=false`)
- Helpers: new tabs, dialogs, downloads, uploads, `isVisibleWithin` / `clickIfVisible`, with framework self-tests (`npm run test:framework`)
- Path aliases: `@core/*`, `@app/*`, `@toolshop/*`
- Optional `WEB_SERVER_COMMAND` to start a local app before tests
- Optional branded browsers: Microsoft Edge and Google Chrome (`BRANDED_BROWSERS=true`)
- Optional `IGNORE_HTTPS_ERRORS` for internal environments with self-signed certificates
- Stricter TypeScript (unused code, implicit returns) and extra Playwright lint rules
- Clear report note and doctor warning when a site blocks tests with a bot check (e.g. Cloudflare)
