# Knowledge

Everything the AI agents know about **your app** and **how to write tests here** lives in this folder. Agents read it before every task, and humans can read it too. The better it is, the better the tests.

| File | Who writes it | What it is |
|---|---|---|
| `app/overview.md` | **You** (start here) | What your app does, who uses it, main flows, business rules, what tests must never touch |
| `app/docs/` | **You** (optional) | Requirements, user stories, acceptance criteria, API docs. Any text or Markdown files |
| `pages/index.md` | Agents keep it updated | Every page of your app and how far its tests have got |
| `pages/<page>.md` | page-explorer agent | Page profile: every element, link, form and behavior found on one page |
| `workflow.md` | Framework | The page-by-page loop: explore → plan → review → generate → heal |
| `guardrails.md` | Framework | Safety rules agents must follow (no production writes, no real payments, no secrets) |
| `conventions.md` | Framework | How page objects and tests are written in this project |
| `test-strategy.md` | Framework | What "good coverage" means for one page, and how tests are tagged |
| `review-checklist.md` | Framework | What a human checks at each review point |
| `environment-issues.md` | Agents keep it updated | Problems with the test environment (site down, overloaded, bot checks), one line each, so patterns show up |

You can edit the framework files too. For example, add a rule to `conventions.md` and every agent follows it from then on.
