# The page-by-page workflow

Tests are built one page at a time, in small steps a person reviews. Finish one page (green tests, committed), then start the next. This keeps every change small enough to check, and the suite is useful from the first page on.

```
 knowledge/app/overview.md  ← you describe the app (once)
            │
 /map-site (optional)       → knowledge/pages/index.md   list of pages to cover
            │
 ┌──────────▼───────────── for each page ─────────────────────────────┐
 │ /explore-page <page> <url>   page-explorer                          │
 │     → knowledge/pages/<page>.md        what is on the page          │
 │     → src/app/pages/<page>.page.ts     page object (+ fixture)      │
 │     → tests/<page>/<page>.page-check.spec.ts                        │
 │                        ✋ review 1                                   │
 │ /plan-page <page>            test-planner                           │
 │     → specs/<page>.plan.md   (Status: draft)                        │
 │                        ✋ review 2 → you set Status: approved        │
 │ /generate-tests <page>       test-generator                         │
 │     → tests/<page>/<feature>.spec.ts                                │
 │ /heal-tests <page>           test-healer                            │
 │     → fixes broken locators and timing; reports possible bugs       │
 │                        ✋ review 3 → commit                          │
 └─────────────────────────────────────────────────────────────────────┘
```

## Before the first page

1. `npm run setup` connects the framework to your site and sets `TEST_ENV` in `.env`. The agents use that environment.
2. `npm run doctor` shows no ✗.
3. `npx playwright test tests/starter.spec.ts --project=desktop-chrome`: the "home page loads" check passes. (The accessibility check may find real problems on your site. That's a finding, not a setup problem: list it under "Known issues" in the overview.)
4. Fill in `knowledge/app/overview.md`. Ten minutes here saves a lot of review later.
5. If your app needs a login, explore the login page first (and the sign-up page, if visitors can create accounts). That sets up "log in once" for every later page. When your site lets visitors sign up, the framework creates a throwaway account for each run and deletes it afterwards, so you don't need to keep a test password anywhere. See "Test accounts" in `knowledge/conventions.md`.

## Running the commands

Both work the same way and use the same agents, rules and files.

| Step | Claude Code | GitHub Copilot (VS Code, Agent mode) |
|---|---|---|
| What should I do next? | `/what-next` | `/what-next` |
| Map the site | `/map-site` | `/map-site` |
| Explore a page | `/explore-page home /` | `/explore-page`, then answer the questions |
| Plan | `/plan-page home` | `/plan-page` |
| Generate | `/generate-tests home` | `/generate-tests` |
| Heal | `/heal-tests home` | `/heal-tests` |
| Turn a recording into code | `/from-recording checkout "guest can buy one item"` | `/from-recording` |

A Chrome window opens while the agents explore, so you can watch what they do. The first time, your editor asks you to allow the `playwright-test` MCP server: allow it.

## How the agents see your site

The agents drive a real browser through Playwright's own MCP server (`npx playwright run-test-mcp-server`, set up in `.mcp.json` and `.vscode/mcp.json`). Before exploring, the server runs a **seed test**, so the agent starts with exactly the settings your tests use: `BASE_URL` and `START_PATH` (the page your app starts on), test id attribute, device, blocked ads (`BLOCK_URLS`), and the saved login if there is one.

| Seed | Starting point |
|---|---|
| `tests/seed.spec.ts` | Your home page, not logged in |
| `tests/seed.logged-in.spec.ts` | Your home page, logged in (created after the login page is explored) |

## Recording instead of planning

Prefer to show rather than describe? Record the flow, then let an agent turn it into proper project code:

```bash
npm run record                 # opens your site; click through the flow, then close the window
npm run record -- /products    # start on another page
npm run record -- --logged-in  # start logged in
```

Then `/from-recording <page> "<what the flow does>"`. The recording-converter moves the locators into the page object, adds the flow to the page's plan as a new scenario (marked for your review), and writes a test that follows the conventions. The raw recording lives in `tests/.scratch/`, which git and normal test runs ignore.

## Running one page's tests

Every page gets its own npm script, added by the agents (or by you with `npm run page-script -- <page>`):

```bash
npm run test:home                                 # every browser and device
npm run test:home -- --project=desktop-chrome     # one browser, faster
npm run test:home -- --project=desktop-chrome --headed   # watch it run
```

## How a page's Status is decided

`npm run plan:check -- <page> --update-index` counts it, no AI involved: the agents run it at the end of every step. A page is `green` only when every scenario in its approved plan has a test and all of them passed on desktop and mobile Chrome. Possible bugs (`test.fail`) are counted in the Notes column. `blocked` is the only Status a person or agent sets by hand.

## Page names

Use a short, lowercase name with dashes, the same in every step: `home`, `login`, `product-details`, `order-history`. The name decides every file name: `knowledge/pages/order-history.md`, `src/app/pages/order-history.page.ts`, `specs/order-history.plan.md`, `tests/order-history/`, `npm run test:order-history`.

## Going back a step

Nothing is final. If a plan shows the page object is missing something, run `/explore-page` again: it updates the profile and page object instead of starting over. If you change an approved plan, run `/generate-tests` again for the new or changed scenarios only.

## After upgrading Playwright

The agents call Playwright MCP tools by name, and names sometimes change between versions. After `npm install @playwright/test@<new version>`, run:

```bash
npm run agents:check     # every tool the agents use still exists
```

If it reports missing tools, update the tool lists in `ai/agents/*.md` and run `npm run agents:build`.
