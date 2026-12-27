# Copilot instructions

Follow `AGENTS.md` in the repository root. It is the single source of rules for this project, and it lists the knowledge files to read before any task (`knowledge/guardrails.md` first).

The most important rules:

- Tests import `{ test, expect }` from `@app/fixtures` and use page objects from `src/app/pages`.
- Locators: `getByRole` → `getByLabel` → `getByText` → `getByTestId` → CSS last. Never XPath.
- No `waitForTimeout`, `networkidle`, `force: true` or `test.only`.
- Never weaken an assertion to make a test pass. Never read `.env`.

Custom agents (`.github/agents`) and prompts (`.github/prompts`) are generated from `ai/` by `npm run agents:build`.
