---
agent: test-planner
description: "Step 2 for a page: write its test plan for you to review"
---

<!-- Generated from ai/commands/plan-page.md by "npm run agents:build". Edit that file, not this one. -->

Write the test plan for page `${input:page:Page name, for example home}`.

The plan goes to `specs/${input:page}.plan.md` with `Status: draft`. If the page name is missing, ask for it. If `knowledge/pages/${input:page}.md` doesn't exist, stop and suggest `/explore-page ${input:page} <url>` instead.
