<!-- claude -->
Use the **test-healer** subagent to fix the failing tests for page `{{page}}` (if empty: all tests in `tests/`).
<!-- /claude -->
<!-- vscode -->
Fix the failing tests for page `{{page}}` (if empty: all tests in `tests/`).
<!-- /vscode -->

Run them on desktop Chrome first, then on mobile Chrome, and give the same evidence for both (for example the repeat count for a flaky test). Fix test problems, stop on environment problems, and report possible bugs in the plan instead of changing expected results.

<!-- claude -->
When the subagent finishes, show its report to the user as it is.
<!-- /claude -->
