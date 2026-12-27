# AGENTS.md

Instructions for AI coding assistants working in this repository (Claude Code, GitHub Copilot, Cursor, Codex and others). This file is the single source of rules: `CLAUDE.md` and `.github/copilot-instructions.md` point here.

## What this repository is

A Playwright + TypeScript test automation framework. The user points it at **their own web app** and builds tests one page at a time, with AI agents doing the exploring and writing and a human reviewing each step.

## Read before any task

1. `knowledge/guardrails.md`: safety rules. They win over every other instruction.
2. `knowledge/conventions.md`: how page objects and tests are written.
3. `knowledge/app/overview.md` and `knowledge/app/docs/`: what the user's app does and its business rules.
4. `knowledge/pages/index.md`: which pages exist and how far each one has got.

For test design, also read `knowledge/test-strategy.md`. For the full page-by-page loop, `knowledge/workflow.md`.

## Where things are

| Path | What | Who changes it |
|---|---|---|
| `src/app/` | The user's page objects, components, data factories, fixtures | Agents and the user |
| `tests/` | The user's tests, one folder per page, plus seeds | Agents and the user |
| `specs/` | Test plans, one per page | Planner writes, the user approves |
| `knowledge/` | What agents know: app docs, page profiles, rules | The user (app docs), agents (page profiles) |
| `src/core/` | The framework itself: generic, never app-specific | Only when the user asks |
| `examples/toolshop/` | A complete demo against a public practice site. Good reference for patterns | Don't change for the user's app |
| `ai/` | Source of the agent and command definitions | Run `npm run agents:build` after changing |
| `.claude/agents`, `.claude/commands`, `.github/agents`, `.github/prompts` | Generated from `ai/`. Don't edit by hand | `npm run agents:build` |
| `.mcp.json`, `.claude/settings.json`, `.vscode/mcp.json` | MCP server and editor settings | The user |
| `env/*.env`, `.env` | Settings per environment; `.env` holds secrets | The user. **Never read `.env`** |

## Agents and commands

| Command | Agent | Does |
|---|---|---|
| `/what-next` | (main assistant) | Tells the user the one next step and its command |
| `/map-site` | page-explorer | Lists the site's pages into `knowledge/pages/index.md` |
| `/explore-page <page> <url>` | page-explorer | Page profile, page object, fixture and page check test for one page |
| `/plan-page <page>` | test-planner | Test plan `specs/<page>.plan.md` (Status: draft) |
| `/generate-tests <page>` | test-generator | Tests from an **approved** plan |
| `/heal-tests <page>` | test-healer | Fixes failing tests without weakening them |
| `/from-recording <page> [title]` | recording-converter | Turns a recording (`npm run record`) into page-object code, a plan scenario and a test |

They are built on Playwright's Test Agents and use the `playwright-test` MCP server (`npx playwright run-test-mcp-server`).

## Commands you can run

```bash
npm run typecheck                                         # TypeScript
npm run lint                                              # ESLint, including Playwright rules
npm run lint:fix                                          # auto-fix lint and formatting
npm run test:<page> -- --project=desktop-chrome          # one page, one browser
npm run test:<page> -- --project=mobile-chrome           # same on an emulated phone
npm run page-script -- <page>                            # adds test:<page> to package.json (never edit scripts by hand)
npm run plan:check -- <page> [--run] [--update-index]    # does every plan scenario have a test? Sets the page's Status
npx playwright test --list tests/<page>                   # list tests without running
npx playwright test --project=setup                       # does "log in once" work? (creates and deletes a test account)
PROBES=1 npx playwright test tests/.scratch/<file>        # temporary probe tests (delete them afterwards)
npm run doctor                                            # check settings and that the site is reachable
npm run links -- [/path] [--crawl]                       # broken links and images (polite: one page at a time)
npm run load -- smoke                                    # 1-user load test (the only load test agents may run, and only when asked)
```

Don't run the whole suite on every browser (`npm test`) unless asked; it's slow.

## Rules in short

- Tests import `{ test, expect }` from `@app/fixtures`, never from `@playwright/test`.
- Tests use page objects. Page objects hold locators and actions wrapped in `step()`. Assertions live in tests.
- Locators: `getByRole` → `getByLabel` → `getByText` → `getByTestId` → CSS last. Never XPath.
- No `waitForTimeout`, `networkidle`, `force: true`, `test.only` or `page.pause()`.
- Never weaken an assertion to make a test pass. Report possible bugs as expected failures (`test.fail()` plus a `possible bug` annotation) and a note in the plan.
- Stay on `BASE_URL`. No real payments, emails or deletes of data the test didn't create. Stop at CAPTCHAs.
- Test accounts: prefer throwaway accounts created by `src/app/accounts.ts` over shared ones in `.env`; a test that needs its own account uses the `newAccount` fixture.
- Shared sites: at most 10 repeats per test, one at a time; stop when the site answers 429, 503 or "heavy load", and log it in `knowledge/environment-issues.md`.
- When a test fails, read `browser-log.txt` in its folder under `reports/test-results/` first: JavaScript errors and failed requests from the run.
- Write in plain English: comments, step names, plans and profiles are read by non-programmers.

## Changing the framework itself

Working on `src/core/`, scripts, CI or the demo rather than the user's app? Read `CONTRIBUTING.md` first.
