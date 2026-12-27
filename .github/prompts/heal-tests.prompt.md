---
agent: test-healer
description: "Step 4 for a page: fix failing tests and report possible bugs"
---

<!-- Generated from ai/commands/heal-tests.md by "npm run agents:build". Edit that file, not this one. -->

Fix the failing tests for page `${input:page:Page name, for example home, or leave empty for all tests}` (if empty: all tests in `tests/`).

Run them on desktop Chrome first, then on mobile Chrome, and give the same evidence for both (for example the repeat count for a flaky test). Fix test problems, stop on environment problems, and report possible bugs in the plan instead of changing expected results.
