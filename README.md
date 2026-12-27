# playwright-ai-starter

![Playwright 1.65](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node 22.18+](https://img.shields.io/badge/Node-22.18%2B-5FA04E?logo=nodedotjs&logoColor=white)
![Claude Code and GitHub Copilot](https://img.shields.io/badge/AI%20agents-Claude%20Code%20%7C%20GitHub%20Copilot-8A63D2)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

**A Playwright + TypeScript test framework where AI agents automate your website one page at a time, and you approve every step.**

Point it at a site, describe the app in a page of plain English, and the agents explore a page, write its page object, plan the tests, generate them, and fix what breaks. You review at three checkpoints. What you end up with is ordinary Playwright code you own: page objects, fixtures and tests that run in CI with or without the AI.

<p align="center">
  <a href="https://github.com/SkurikhinIvan/playwright-ai-starter/releases/latest/download/playwright-ai-starter.zip"><b>⬇ Download the latest version (zip)</b></a>
  &nbsp;·&nbsp;
  <a href="#start-here">Start here</a>
  &nbsp;·&nbsp;
  <a href="showcase/notes-app-login">See real output</a>
</p>

## Watch the demo

<!--
  VIDEO: on github.com, open this file, click the pencil (Edit), and drag your .mp4 onto the line below.
  GitHub uploads it and puts a link like https://github.com/user-attachments/assets/... in its place.
  Keep that link on a line of its own and the video plays right here.
  Limit: 10 MB on a free GitHub plan, 100 MB on a paid one.
-->

*From an empty Mac to tested page objects for a real app's login page: setup installs the tools, the agents explore the page and write a plan, I approve it, and the agents write and run the tests.*

## How it works

```
 pick a page ──► /explore-page ──► /plan-page ──► ✋ you approve ──► /generate-tests ──► /heal-tests ──► ✅ green
                  page object       plan in                           tests that use     fixes locators,
                  + page profile    plain English                     the page object    reports real bugs
```

## What it produced for one page

The [showcase](showcase/notes-app-login) holds everything the agents wrote for the login page of a public practice app ([Expand Testing Notes App](https://practice.expandtesting.com/notes/app)), unchanged: **15 plan scenarios, 15 covered, 6 browsers and devices, 3 possible bugs reported.**

**The plan a person approves** ([full plan](showcase/notes-app-login/specs/login.plan.md))

```markdown
#### 1.1. signing in with a correct email and password opens My Notes @smoke @destructive

**Steps:**
  1. Open the login page as a new customer created for this test
    - expect: The "Login" heading is visible
  2. Type the customer's email into Email address
  3. Type the customer's password into Password
  4. Click the Login button
    - expect: The address is /notes/app
    - expect: The "+ Add Note" button is visible
```

**The page object** ([full file](showcase/notes-app-login/src/app/pages/login.page.ts)): role and label locators, every action a readable step

```ts
constructor(private readonly page: Page) {
  this.emailInput = page.getByLabel('Email address');
  this.passwordInput = page.getByLabel('Password');
  this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
  this.addNoteButton = page.getByRole('button', { name: '+ Add Note' });
}

async logIn(email: string, password: string): Promise<void> {
  await step(`Log in as ${email}`, async () => {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  });
}
```

**The test** ([full file](showcase/notes-app-login/tests/login/signing-in.spec.ts)): `newAccount` is a throwaway account made through the app's API and deleted afterwards

```ts
test('signing in with a correct email and password opens My Notes @smoke @destructive',
  { annotation: { type: 'scenario', description: '1.1' } },
  async ({ newAccount, loginPage, page }) => {
    await loginPage.open();
    await loginPage.logIn(newAccount.email, newAccount.password);

    await expect(page).toHaveURL(/\/notes\/app$/);
    await expect(loginPage.addNoteButton, 'the customer should be signed in').toBeVisible();
  });
```

**A possible bug it reported instead of hiding** ([all three](showcase/notes-app-login/specs/login.plan.md#possible-bugs))

> The login page is 502 px wide on a 393 px phone screen, so the form is cut off until you scroll sideways. Cause: `min-width: 500px` on the site's wrapper. The test stays, marked as an expected failure, until a person decides.

> **Status:** v0.4. Run end to end with Claude Code on two public practice apps. See the [roadmap](#roadmap) for what is still unproven.

---

## Why this framework

**1. You don't have to be an automation engineer to start.**
One setup script installs Node.js, the packages and the browsers, then asks a few plain questions about your site. `npm run doctor` checks everything, and `npm run next` (or `/what-next` in your AI editor) always tells you the next step. Errors say what to do, not just what failed.

**2. The AI works in reviewed steps, not one giant prompt.**
Each page goes through explore → plan → generate → heal. Nothing is generated until a person sets the plan to `Status: approved`, and `npm run plan:check` proves every approved scenario got a test. A page backlog in [`knowledge/pages/index.md`](knowledge/pages/index.md) tracks every page from `todo` to `green`.

**3. The agents know your app and see what your tests see.**
They read the [`knowledge/`](knowledge/) folder (your app overview, page profiles, conventions and test strategy) before they touch anything. They drive a real browser through Playwright's own MCP server, started from a seed test, so they use the same URL, test ids, device and login as your tests.

**4. Clear guardrails, and the risky ones are locked.**
The agents stay on your site, skip payments and real emails, and never loosen an assertion to make a test pass. When the app looks wrong, the healer reports a possible bug instead of hiding it. Some rules are enforced, not just written: Claude Code is blocked from reading `.env` and saved logins, and the load test script refuses to run anything bigger than a smoke test for an AI agent. See [`knowledge/guardrails.md`](knowledge/guardrails.md).

**5. One source, two editors.**
Five agents and seven commands live once in [`ai/`](ai/) and are built for both Claude Code and GitHub Copilot. `npm run agents:check` fails if they drift or use a tool your Playwright version doesn't have.

**6. More than UI tests on day one.**
Desktop and mobile browsers, accessibility (axe, WCAG 2.2 A/AA), API tests with schema checks, an optional database layer, Lighthouse audits, broken link checks and k6 load tests. All run from `npm run` commands with the same settings.

**7. Failures are easy to debug.**
Every failed test gets a trace, screenshot, video and a `browser-log.txt` with JavaScript errors, failed requests and console errors. Tests that pass only on retry go to a flaky-test log instead of disappearing.

**8. Safe by default.**
`READ_ONLY=true` skips every test that changes data. Load tests beyond a smoke run need explicit permission per environment, and AI agents can't start them. When visitors can sign up, each run makes a throwaway account and deletes it after, so there are no shared passwords to leak or lock out.

**9. A real template, not a demo with extras.**
`src/core` never mentions the demo app: delete `examples/` and everything still works. Strict TypeScript, lint rules that catch flaky-test patterns (missing `await`, fixed sleeps), self-tests for the framework's own helpers, and CI with four parallel shards and merged reports.

---

## Start here

You only need [VS Code](https://code.visualstudio.com). Setup installs the rest.

1. **Get the code**: [download the latest zip](https://github.com/SkurikhinIvan/playwright-ai-starter/releases/latest/download/playwright-ai-starter.zip) and unzip it, or `git clone https://github.com/SkurikhinIvan/playwright-ai-starter.git`.
2. **Open the folder in VS Code** and choose **Yes, I trust the authors**. Setup starts by itself in the terminal.
   Nothing started? Run `bash setup.sh` (macOS / Linux) or `powershell -ExecutionPolicy Bypass -File setup.ps1` (Windows).
3. **Follow the terminal.** At the end it offers to connect your website and prints what to do next.
4. **Let the agents build your tests**: in Claude Code, or Copilot Chat in Agent mode, type `/what-next`.

Want to see it work first? `npm run demo` runs the built-in demo suite against the public [Practice Software Testing](https://practicesoftwaretesting.com) "Toolshop" app, and `npm run report` opens the results.

Already have Node.js 22.18+? `npm install` is enough. No local setup at all? **Code → Codespaces → Create codespace** on GitHub.

| Playwright HTML report | Allure report |
|---|---|
| ![HTML report](docs/images/html-report.png) | ![Allure report](docs/images/allure-overview.png) |

## Connect your own website

```bash
npm run setup     # asks for your URL and test account, writes the settings for you
npm run doctor    # confirms your site is reachable
npm test          # runs the starter tests in tests/
```

Step-by-step guide: [docs/add-your-site.md](docs/add-your-site.md).

## Automate a page with the agents

Open the project in **Claude Code** or **VS Code with GitHub Copilot** (Agent mode).

1. Describe your app in [`knowledge/app/overview.md`](knowledge/app/overview.md): who uses it, the main flows, business rules, and what tests must never touch.
2. Then, for each page:

| Step | Command | You get | You do |
|---|---|---|---|
| Explore | `/explore-page login /login` | Page profile, page object, fixture, a page check test | Review |
| Plan | `/plan-page login` | `specs/login.plan.md` (`Status: draft`) | Edit, set `Status: approved` |
| Generate | `/generate-tests login` | Tests in `tests/login/`, run with `npm run test:login` | |
| Heal | `/heal-tests login` | Locators and timing fixed; possible bugs reported | Review, commit |

Prefer clicking to describing? `npm run record` records your clicks, and `/from-recording` turns them into page objects, a plan scenario and a test. Optional first step: `/map-site` fills the page backlog from your site's navigation. Full guide: [knowledge/workflow.md](knowledge/workflow.md).

## Everyday commands

| Command | What it does |
|---|---|
| `npm run setup` | Connects the framework to your website |
| `npm run doctor` | Checks Node, browsers, settings and that your site is reachable |
| `npm test` | Every test on every browser and device |
| `npm run test:smoke` | Quick check: `@smoke` tests on desktop Chrome + API |
| `npm run test:mobile` | Emulated Android phone, iPhone and iPad |
| `npm run test:<page>` | Tests for one page, for example `npm run test:login` |
| `npm run test:ui` | Playwright's visual runner: click to run, watch each step |
| `npm run report` | HTML report of the last run (`report:allure` for Allure) |
| `npm run links -- --crawl` | Broken links and images across the site |
| `npm run load -- smoke` | A small k6 load test |

All 39 commands, grouped the same way as in `package.json`: [docs/commands.md](docs/commands.md). Switch environments with `TEST_ENV`, for example `TEST_ENV=staging npm test`.

## What's inside

| Area | What you get |
|---|---|
| **Settings** | `demo`, `dev`, `staging`, `prod` profiles, checked with Zod; clear message on a missing or wrong value |
| **Your site as it is** | Apps under a path (`/portal`) and ad blocking in the test browser, both set up by `npm run setup` |
| **Browsers** | Chrome, Firefox, Safari (WebKit), Pixel 7, iPhone 15, iPad Pro; real Edge and Chrome opt-in |
| **Test code** | Page objects, fixtures, readable `test.step` names, short `@core/` and `@app/` imports |
| **Login** | Log in once per run (`storageState`); throwaway accounts when your site allows sign-up |
| **Test data** | Factories plus automatic cleanup, even when a test fails |
| **API** | Typed client, Zod schemas checked field by field |
| **Database** | Optional MySQL/MariaDB, PostgreSQL or SQL Server checks; driver installed only when you use it |
| **Accessibility** | axe-core, WCAG 2.2 A/AA; known issues tracked with ticket links |
| **Structure checks** | ARIA snapshots that survive styling changes |
| **Helpers** | New tabs, dialogs, downloads, uploads, "visible within X seconds", each with self-tests |
| **Debugging** | Trace, screenshot, video and browser log on failure; flaky-test log |
| **Reports** | Playwright HTML and a single-file Allure report |
| **Performance** | Lighthouse scores and Core Web Vitals; k6 smoke, load, stress, spike and soak profiles |
| **Site health** | Broken link and image checker that stops when the site starts refusing requests |
| **Recording** | `npm run record` plus an agent that turns the recording into project code |
| **Local apps** | Set `WEB_SERVER_COMMAND` and tests start your app first |
| **CI** | GitHub Actions in the official Playwright image, 4 shards, merged HTML and Allure reports |
| **Code quality** | Strict TypeScript, ESLint rules for test code, Prettier, pre-commit hooks |
| **AI layer** | 5 agents, 7 commands, knowledge folder, guardrails, for Claude Code and GitHub Copilot |

## Project layout

```
├── env/                    Environment profiles (demo, dev, staging, prod)
├── src/
│   ├── core/               The framework itself. Generic, never app-specific
│   │   ├── config/         Settings loading, browser/device projects
│   │   ├── fixtures/       Shared building blocks: env, api, cleanup, db
│   │   ├── auth/           Test accounts: saved login, throwaway sign-ups
│   │   ├── api/            API client and endpoint definitions
│   │   ├── a11y/           Accessibility helper
│   │   ├── helpers/        Tabs, dialogs, downloads/uploads, visibility checks
│   │   ├── diagnostics/    Browser log and bot-check detection
│   │   ├── data/           Cleanup registry, made-up credentials
│   │   ├── db/             Database client + MySQL, PostgreSQL and SQL Server adapters
│   │   ├── reporters/      Flaky-test reporter
│   │   ├── utils/          Small shared helpers (steps, unique ids)
│   │   └── __tests__/      Self-tests for the helpers
│   └── app/                YOUR app: page objects, components, data, fixtures
├── tests/                  YOUR tests (seed tests for the agents, starter.spec.ts)
├── specs/                  Test plans, one per page
├── knowledge/              What the agents know: your app docs, page profiles, rules
├── ai/                     Agent and command sources (built into .claude/ and .github/)
├── load/                   k6 load test scripts
├── examples/toolshop/      The complete demo: pages, API, data, tests
├── scripts/                setup, doctor, plan:check, links, load, lighthouse, record...
├── docs/                   Guides
└── .github/workflows/      CI pipeline
```

## Environments

Settings come from three places, and the first one found wins:

1. Real environment variables (for example, CI secrets)
2. `.env` in the project root: your passwords. Never committed
3. `env/<TEST_ENV>.env`: URLs and non-secret settings. Committed

`TEST_ENV` picks the profile and defaults to `demo`. Every setting is listed with comments in [`src/core/config/env.ts`](src/core/config/env.ts).

## Documentation

- [Add your own site](docs/add-your-site.md)
- [All commands](docs/commands.md)
- [Writing tests](docs/writing-tests.md): conventions, tags, data, accessibility, database checks
- [Mobile testing](docs/mobile-testing.md): emulation, real Android, real iPhone
- [Reports](docs/reporting.md): HTML, Allure, flaky log, Lighthouse
- [Load testing](docs/load-testing.md): k6 profiles, settings and safety rules
- [AI workflow](knowledge/workflow.md): the page-by-page agent loop
- [Guardrails](knowledge/guardrails.md): what the agents will and won't do
- [Troubleshooting](docs/troubleshooting.md)

## Roadmap

- [x] Core framework, demo suite, mobile emulation, accessibility, Allure, Lighthouse, database layer, CI
- [x] AI layer: knowledge folder, guardrails, page-by-page agents for Claude Code and GitHub Copilot
- [x] Browser log on failure, broken link checker, recording to code, k6 load testing
- [ ] Run the agents end to end on more real sites and tune the instructions
- [ ] Verify on Windows, in the dev container, and with GitHub Copilot end to end
- [ ] Real-device cloud option (BrowserStack / LambdaTest)
- [ ] Visual regression (`toHaveScreenshot`)

## Contributing

Issues and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how the project is organized and what `npm run check` expects.

## License

MIT
