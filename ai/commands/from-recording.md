<!-- claude -->
Use the **recording-converter** subagent to turn the recording in `tests/.scratch/recording.spec.ts` into project code:
<!-- /claude -->
<!-- vscode -->
Turn the recording in `tests/.scratch/recording.spec.ts` into project code:
<!-- /vscode -->

- Page: `{{page}}`
- What the flow does: `{{title}}` (if empty, work it out from the recording)

Locators and actions go into the page object, the flow becomes a scenario in `specs/{{page}}.plan.md`, and the test follows the project's conventions. If there is no recording yet, tell the user to run `npm run record` first.

<!-- claude -->
When the subagent finishes, show its report to the user as it is.
<!-- /claude -->
