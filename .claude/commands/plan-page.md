---
description: "Step 2 for a page: write its test plan for you to review"
argument-hint: "<page>"
arguments: [page]
---

<!-- Generated from ai/commands/plan-page.md by "npm run agents:build". Edit that file, not this one. -->

Use the **test-planner** subagent to write the test plan for page `$page`.

The plan goes to `specs/$page.plan.md` with `Status: draft`. If the page name is missing, ask for it. If `knowledge/pages/$page.md` doesn't exist, stop and suggest `/explore-page $page <url>` instead.

When the subagent finishes, show its report to the user as it is, including the questions and the next step.
