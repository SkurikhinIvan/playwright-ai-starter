<!-- claude -->
Use the **page-explorer** subagent to explore one page:
<!-- /claude -->
<!-- vscode -->
Explore one page:
<!-- /vscode -->

- Page name: `{{page}}`
- URL: `{{url}}` (if empty, look it up in `knowledge/pages/index.md`)

Write the page profile, the page object and its fixture, and the page check test, then run the checks. If the page name is missing, ask for it before starting.

<!-- claude -->
When the subagent finishes, show its report to the user as it is, including the next step.
<!-- /claude -->
