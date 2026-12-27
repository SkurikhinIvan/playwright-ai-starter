# Login

| | |
|---|---|
| URL | `/notes/app/login` |
| Needs login | no |
| Page object | `src/app/pages/login.page.ts` (`loginPage` fixture) |
| Explored | 2026-12-27, `dev`, desktop + mobile |

## Purpose

A visitor signs in with email and password and lands on My Notes (`/notes/app`).

## Regions

1. Site header **(shared)**: "Practice" logo, site menu (Demos, Tools, Tips, Test Cases, API Testing, About), "Free ISTQB Mock Exams". All lead outside the Notes App
2. "Buy us a coffee" banner and empty ad spaces **(shared)**
3. Breadcrumb: "Practice" and "Home - My Notes - ..."
4. "Login" heading
5. Error message bar (only after a failed login)
6. Login form: email, password, "Forgot password", "Login"
7. "Login with Google" and "Login with LinkedIn"
8. "Don't have an account? Create a free account!"
9. Footer **(shared)** and a round "back to top" button

No component was created for the header or footer: they belong to the wider site, which is out of scope.

## Elements

| Region | Element | Type | Locator | Notes |
|---|---|---|---|---|
| Content | "Login" heading | heading | `getByRole('heading', { level: 1, name: 'Login' })` | |
| Form | Email address | input | `getByLabel('Email address')` | `data-testid="login-email"`, type is `text` |
| Form | Password | input | `getByLabel('Password')` | `data-testid="login-password"`, hidden characters |
| Form | Login | button | `getByRole('button', { name: 'Login', exact: true })` | |
| Form | Forgot password | link | `getByRole('link', { name: 'Forgot password' })` | |
| Below form | Login with Google | link | `getByRole('link', { name: 'Login with Google' })` | Never click |
| Below form | Login with LinkedIn | link | `getByRole('link', { name: 'Login with LinkedIn' })` | Never click |
| Below form | Create a free account! | link | `getByRole('link', { name: 'Create a free account!' })` | |
| Form | Email field message | text | `getByText(/^Email address is (required\|invalid)$/)` | |
| Form | Password field message | text | `getByText(/^Password (is required\|should be between 6 and 30 characters)$/)` | |
| Error bar | Error message | text | `getByTestId('alert-message')` | No role |
| Error bar | Close (x) | button | `getByTestId('alert-close')` | Has no accessible name |
| My Notes (after login) | + Add Note | button | `getByRole('button', { name: '+ Add Note' })` | Proof that the login worked |

Header, footer, breadcrumb and coffee banner are not in the page object.

## Behaviors observed

- A correct login goes to `/notes/app`, which shows My Notes: "MyNotes", "Profile", "Logout", search, category buttons, "+ Add Note". For a new account: "You don't have any notes in all categories".
- The session is kept in the browser's local storage (`token`; `activeCategory` is stored too).
- Opening `/notes/app/login` while signed in ends on `/notes/app` (My Notes).
- A made-up email shows "Incorrect email address or password" above the form. The API answers `POST /notes/api/users/login` with 401. Both fields keep what was typed.
- The "x" button removes the error message; the email stays filled in.
- Pressing Enter in the password field submits the form.
- After a successful login on a phone-sized screen, Profile and Logout are behind a menu button on My Notes.

## Forms and validation

One form, two fields, both required. Messages appear under the fields after pressing Login.

| Input | Message seen |
|---|---|
| Email empty | "Email address is required" |
| Password empty | "Password is required" |
| Email `not-an-email` | "Email address is invalid" |
| Password of 3 characters | "Password should be between 6 and 30 characters" |
| Password of 31 characters | "Password should be between 6 and 30 characters" |
| Well-formed email and password that match no account | "Incorrect email address or password" (above the form) |

## Links out

| Link or button | Goes to |
|---|---|
| Forgot password | `/notes/app/forgot-password` ("Reset your password": email field, "Send me reset link", "Go back to login") |
| Create a free account! | `/notes/app/register` ("Register": Email address, Name, Password, Confirm Password, "Register") |
| Breadcrumb "Home - My Notes - ..." | `/notes/app/` (welcome page when signed out) |
| Login with Google | `/notes/app/auth/google` (not followed) |
| Login with LinkedIn | `/notes/app/auth/linkedin` (not followed) |
| Buy us a coffee | `buymeacoffee.com` (not followed) |
| Header menu, logo, breadcrumb "Practice", footer "Expand Testing" | Outside the Notes App (not followed) |

## Dynamic content

- Google ad spaces: empty in tests because ad addresses are blocked (`BLOCK_URLS`). No ad pop-up appeared during exploration, so none was closed and no handler was added to `src/app/fixtures.ts`.
- Footer shows a build version ("Version: caf1f917").

## Test accounts

- `src/app/accounts.ts` creates a throwaway account through the API and deletes it after the run. Checked on 2026-12-27: register 201, login 200 (token in `data.token`), delete 200, login after delete 401.
- `tests/auth.setup.ts` logs in once through this page and saves the session to `.auth/user.json`.

## Mobile differences

At 393 x 852:

- The site header menu collapses behind "Toggle navigation". The login form itself has the same elements.
- The page is wider than the screen (502 px of content on a 393 px screen): the fields, the Login button and "Forgot password" are cut off on the right until you scroll sideways.

## Not explored on purpose

- "Login with Google" and "Login with LinkedIn": need real accounts (Do not touch).
- "Send me reset link" on the forgot-password page: not submitted (would send email).
- Register form: opened, not filled in or submitted (belongs to the register page).
- Links that leave `/notes/app`.
- Wrong password on an existing account (only a made-up email was used).

## Questions for the team

- On a phone screen the page scrolls sideways and the form is cut off on the right. Is this a bug? (It looks like one. Not checked on a real phone.)
  **Note (healer, 2026-12-27):** the cause is `min-width: 500px` on the site's `#core` wrapper. Not yet answered whether it is a bug.
- The close button of the error message has no accessible name, so a screen reader can't say what it does. Is this a bug?

## Observations

- Failed logins log "Failed to load resource" errors in the browser console (the 401 response, and blocked ad addresses). No JavaScript errors from the app were seen.
- Phone emulation (Chromium): because the page is too wide, the view is shifted sideways and Playwright's `click()` on the error message's x button fails ("intercepts pointer events") although nothing covers it. A finger tap works, so `closeError()` taps in that case (healer, 2026-12-27).
