---
agent: recording-converter
description: "Turn your recording (npm run record) into a page object, a plan scenario and a proper test"
---

<!-- Generated from ai/commands/from-recording.md by "npm run agents:build". Edit that file, not this one. -->

Turn the recording in `tests/.scratch/recording.spec.ts` into project code:

- Page: `${input:page:Page name the flow belongs to, for example checkout}`
- What the flow does: `${input:title:What the flow does, for example "guest can buy one item"}` (if empty, work it out from the recording)

Locators and actions go into the page object, the flow becomes a scenario in `specs/${input:page}.plan.md`, and the test follows the project's conventions. If there is no recording yet, tell the user to run `npm run record` first.
