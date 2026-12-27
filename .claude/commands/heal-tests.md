---
description: "Step 4 for a page: fix failing tests and report possible bugs"
argument-hint: "<page>"
arguments: [page]
---

<!-- Generated from ai/commands/heal-tests.md by "npm run agents:build". Edit that file, not this one. -->

Use the **test-healer** subagent to fix the failing tests for page `$page` (if empty: all tests in `tests/`).

Run them on desktop Chrome first, then on mobile Chrome, and give the same evidence for both (for example the repeat count for a flaky test). Fix test problems, stop on environment problems, and report possible bugs in the plan instead of changing expected results.

When the subagent finishes, show its report to the user as it is.
