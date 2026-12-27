---
description: "Turn your recording (npm run record) into a page object, a plan scenario and a proper test"
argument-hint: "<page> [title...]"
arguments: [page, title]
---

<!-- Generated from ai/commands/from-recording.md by "npm run agents:build". Edit that file, not this one. -->

Use the **recording-converter** subagent to turn the recording in `tests/.scratch/recording.spec.ts` into project code:

- Page: `$page`
- What the flow does: `$title` (if empty, work it out from the recording)

Locators and actions go into the page object, the flow becomes a scenario in `specs/$page.plan.md`, and the test follows the project's conventions. If there is no recording yet, tell the user to run `npm run record` first.

When the subagent finishes, show its report to the user as it is.

Full input: `$ARGUMENTS`. Everything after the first 1 word(s) is the title.
