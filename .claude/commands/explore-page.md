---
description: "Step 1 for a page: explore it and write its profile, page object and page check test"
argument-hint: "<page> <url>"
arguments: [page, url]
---

<!-- Generated from ai/commands/explore-page.md by "npm run agents:build". Edit that file, not this one. -->

Use the **page-explorer** subagent to explore one page:

- Page name: `$page`
- URL: `$url` (if empty, look it up in `knowledge/pages/index.md`)

Write the page profile, the page object and its fixture, and the page check test, then run the checks. If the page name is missing, ask for it before starting.

When the subagent finishes, show its report to the user as it is, including the next step.
