---
description: "Step 3 for a page: write Playwright tests from its approved plan"
argument-hint: "<page> [scenarios...]"
arguments: [page, scenarios]
---

<!-- Generated from ai/commands/generate-tests.md by "npm run agents:build". Edit that file, not this one. -->

Generate Playwright tests for page `$page` from `specs/$page.plan.md`. Scenarios: `$scenarios` (if empty: every scenario that doesn't have a test yet).

1. Read `specs/$page.plan.md`. If it doesn't contain the line `Status: approved`, stop and tell the user to review and approve it first (knowledge/review-checklist.md, part 2). Don't call any subagent.
2. Run `npm run plan:check -- $page` and use its list of scenarios without a test (or the scenarios the user named). Group them by suite.
3. For each suite, one after another (never in parallel, since scenarios of a suite share a file), call the **test-generator** subagent in **suite mode**: give it the page name, the suite name and its scenario numbers, and tell it not to do the "Finish" step.
4. When all suites are done, do "Finish" once yourself:
   ```bash
   npm run page-script -- $page
   npm run typecheck
   npm run lint:fix && npm run lint
   npm run plan:check -- $page --run --repeat 3 --update-index
   ```
   `plan:check` sets the page's Status. Don't set it yourself.
5. Show the user one combined table (scenario → file → passed / failed), the `plan:check` summary, and the next step: `/heal-tests $page` if anything failed, otherwise review (knowledge/review-checklist.md, part 3) and commit.

Full input: `$ARGUMENTS`. Everything after the first 1 word(s) is the scenarios.
