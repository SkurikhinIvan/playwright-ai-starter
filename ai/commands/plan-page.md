<!-- claude -->
Use the **test-planner** subagent to write the test plan for page `{{page}}`.
<!-- /claude -->
<!-- vscode -->
Write the test plan for page `{{page}}`.
<!-- /vscode -->

The plan goes to `specs/{{page}}.plan.md` with `Status: draft`. If the page name is missing, ask for it. If `knowledge/pages/{{page}}.md` doesn't exist, stop and suggest `/explore-page {{page}} <url>` instead.

<!-- claude -->
When the subagent finishes, show its report to the user as it is, including the questions and the next step.
<!-- /claude -->
