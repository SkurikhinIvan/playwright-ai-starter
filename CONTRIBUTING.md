# Contributing to the framework

This file is for changes to the framework itself: `src/core/`, scripts, CI, the AI agent definitions, or the Toolshop demo. For writing tests for your own app, see `AGENTS.md` and `knowledge/`.

## Architecture rules

- `src/core/` is generic and must **never** reference Toolshop or any specific app. Deleting `examples/` must not break anything.
- `examples/toolshop/` is the full demo and uses the framework exactly as a new user would.
- `src/app/` and `tests/` are the empty slots for the user's own site. Keep them nearly empty in the template: `tests/seed.spec.ts` (agent seed, single test) and `tests/starter.spec.ts` (first checks).
- Settings: `env/<TEST_ENV>.env` (committed, no secrets) + `.env` (secrets, ignored), validated with Zod in `src/core/config/env.ts`. Default `TEST_ENV` is `demo`; `npm run setup` writes the user's `TEST_ENV` into `.env`, which is also how the MCP server finds the user's environment.
- Projects in `src/core/config/projects.ts`: `setup`, `desktop-chrome|firefox|safari`, `mobile-chrome` (Pixel 7), `mobile-safari` (iPhone 15), `tablet` (iPad Pro 11), `api`. Files `*.api.spec.ts` and `*.db.spec.ts` run only in `api` (no browser). Optional `edge` and `chrome-stable` with `BRANDED_BROWSERS=true`.
- Optional modules turn on via config: database (`DB_CLIENT`), Allure (`ALLURE_ENABLED`), Lighthouse budgets (`LH_MIN_*`), local app start (`WEB_SERVER_COMMAND`).

## Code conventions for the framework

- `package.json` scripts are grouped into numbered sections. Each section starts with a `"// ---- N. NAME ----": "# ..."` key that says what its scripts are for (running it is a harmless shell comment). Put a new script in the right section and update that line. `scripts/page-script.ts` adds page scripts to "4. YOUR PAGES". Keep the README "Commands" section in the same order.
- Imports use aliases: `@core/*`, `@app/*`, `@toolshop/*`. Inside `src/core`, relative imports are fine.
- New helpers in `src/core/helpers` need a self-test in `src/core/__tests__` (local `page.setContent` pages only, no network). Run with `npm run test:framework`.
- Comments and docs in plain English for non-experts. No buzzwords.
- Strict TypeScript and the ESLint Playwright rules apply everywhere. `complexity` is off for `scripts/**` only.

## Test accounts

`src/core/auth/accounts.ts` is generic: `testAccount()` (used by `tests/auth.setup.ts`), `removeTestAccount()` (`tests/auth.teardown.ts`) and `newAccountFixture()`. The app-specific part is `src/app/accounts.ts` (`AccountSource`: `create`, optional `remove`), which the template ships as `undefined`. The `setup` project has `teardown: 'teardown'`; a teardown project with no files is fine. Never let core import `src/app/accounts.ts`; app files pass it in.

## Load tests

`load/` holds k6 scripts (TypeScript run by k6 itself, with its own `load/tsconfig.json` and `@types/k6`; `npm run typecheck` checks both projects). `scripts/load.ts` is the only way they should be started: it applies the safety rules and passes settings as environment variables. `scripts/k6-install.mjs` pins the k6 version (update `VERSION` and test `npm run load -- smoke` against a local server, never a public site).

## AI agents

- Sources live in `ai/agents.config.ts` (descriptions, tools, arguments, and `editors`: which AI tools to build for) plus `ai/agents/*.md` and `ai/commands/*.md` (instructions). `npm run agents:build` writes the Claude Code files (`.claude/agents`, `.claude/commands`) and the GitHub Copilot files (`.github/agents`, `.github/prompts`), and deletes generated files of an editor that was removed from `editors`. Never edit the generated files. The hand-written editor settings live in their normal places: `CLAUDE.md`, `.mcp.json`, `.claude/settings.json` (Claude Code) and `.github/copilot-instructions.md`, `.vscode/mcp.json`, `.github/workflows/copilot-setup-steps.yml` (Copilot).
- Command Markdown can have editor-only blocks: `<!-- claude -->...<!-- /claude -->` and `<!-- vscode -->...<!-- /vscode -->`. Arguments are written `{{name}}` and become `$1`, `$2` (Claude Code) or `${input:name:hint}` (VS Code).
- Agent prompts are based on the ones `npx playwright init-agents` generates, with this project's rules added. When upgrading Playwright, run `npx playwright init-agents --loop=claude` in a scratch copy and compare: new tools or changed instructions may be worth bringing over.
- `npm run agents:check` starts the `playwright-test` MCP server, lists its tools, and fails if an agent uses a tool that no longer exists. It also fails if the generated files are out of date. CI runs it.
- Shared rules belong in `knowledge/`, not in agent prompts. Agents should read the knowledge files rather than repeat them.

## Gotchas learned the hard way

- **Never use a shared account for failed-login tests.** Toolshop locks an account after 3 failed attempts (this happened once and had to be unlocked via the admin API). Use a made-up email.
- Toolshop sometimes shows a Cloudflare "verify you are human" page. The `page` fixture adds a "blocked by bot protection" note to failures, and `npm run doctor` warns. Don't try to bypass it; see "Verify you are human" in `docs/troubleshooting.md`.
- On mobile, Toolshop hides navigation behind "Toggle navigation" and search behind a "Filters" button. Page objects handle this.
- Search results refresh after the caption appears; poll the product names instead of reading them once.
- `@axe-core/playwright` types can clash with newer Playwright types, hence `page as never` in `a11y.ts`.
- The MCP server's `generator_write_test` only writes inside a project's `testDir` (`TEST_DIR`). Page objects are written with normal file-edit tools.
- The planner/generator `*_setup_page` tools pick the first top-level project if none is given. Agents always pass `project: desktop-chrome`.

## Setup automation

`./setup.sh` / `setup.ps1` install Node 22.18+ if missing, then `npm ci`. `postinstall` (`scripts/postinstall.mjs`) downloads browsers (skipped on CI). `scripts/preflight.mjs` runs before every test command and explains what is missing. `scripts/ensure-setup.mjs` runs on VS Code folder open (`.vscode/tasks.json`). Allure 3 (`allure` npm package, config in `allurerc.mjs`) needs no Java.

## Before saying a change is done

```bash
npm run check            # type-check, lint, Prettier
npm run agents:check     # agent tools exist and generated files are current
npm run test:framework   # helper self-tests
npm run demo             # demo suite
```

All demo tests should pass; the `@db` test skips unless a database is configured.

## Status

Done: core framework, Toolshop demo (UI, API, a11y, mobile, DB test), Allure 3, Lighthouse, flaky-test log, doctor/setup/preflight scripts, CI with sharding, dev container, helpers, path aliases, branded browsers, AI layer (knowledge folder, page-by-page agents for Claude Code and Copilot, MCP config).

Verified on Chromium only. Not yet run: Firefox/WebKit projects, the GitHub Actions workflow, the dev container, the database adapters against real databases, the agents end to end on 2 to 3 real sites.

Ideas: real-device cloud (BrowserStack/LambdaTest), visual regression.
