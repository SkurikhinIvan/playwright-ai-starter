# Pages

The test backlog for your app, one row per page. Agents update this table at the end of each step. You can also add rows by hand, or run `/map-site` to fill it from your site's navigation.

**Status** goes: `todo` → `explored` → `planned` → `approved` → `generated` → `green`. `blocked` means something needs a human; check the Notes column.

| Page | URL | Login | Profile | Page object | Plan | Tests | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| login | /notes/app/login | no | [profile](login.md) | [login.page.ts](../../src/app/pages/login.page.ts) | [login](../../specs/login.plan.md) | `tests/login/` | green | [15/15 covered · 3 possible bug(s)] Email and password form. Never use the Google or LinkedIn buttons. Phone screen: page scrolls sideways (see profile) |
| register | /notes/app/register | no | | | | | todo | Sign-up form. Accounts can also be created through the API (see overview). Never use the Google or LinkedIn buttons |
| my-notes | /notes/app | yes | | | | | todo | Signed-in view of the app's home address: search, category filters, note cards, "+ Add Note" |
| note | /notes/app/notes/{id} | yes | | | | | todo | One note, opened with "View" on a note card. Needs a note to exist first |
| profile | /notes/app/profile | yes | | | | | todo | "Account details" and "Change password" tabs (same address), "Delete Account" |
| home | /notes/app | no | | | | | todo | Signed-out welcome page at the same address as my-notes: "Login", "Create an account" |
| forgot-password | /notes/app/forgot-password | no | | | | | todo | "Send me reset link" form. Never submit it with a real email address |
