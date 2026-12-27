---
agent: test-generator
description: "Step 3 for a page: write Playwright tests from its approved plan"
---

<!-- Generated from ai/commands/generate-tests.md by "npm run agents:build". Edit that file, not this one. -->

Generate Playwright tests for page `${input:page:Page name, for example home}` from `specs/${input:page}.plan.md`. Scenarios: `${input:scenarios:Scenario numbers like 1.1, 2.3, or leave empty for all new ones}` (if empty: every scenario that doesn't have a test yet).

Follow your instructions, starting with the gate: the plan must contain `Status: approved`. Work through every suite, one after another, then do "Finish" once.
