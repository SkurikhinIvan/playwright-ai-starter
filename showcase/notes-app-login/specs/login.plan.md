# Login test plan

Status: approved

> Change `draft` to `approved` when you have reviewed this plan (knowledge/review-checklist.md, part 2).
> Page profile: `knowledge/pages/login.md` · Page object: `src/app/pages/login.page.ts` · Sources: `knowledge/app/overview.md` (`knowledge/app/docs/` has no app documents yet)

## Application Overview

The login page of the Notes App (/notes/app/login): a visitor signs in with email and password and lands on My Notes (/notes/app). Every scenario starts in a fresh, signed-out browser. "A made-up login" means a new example.com address that matches no account, with any password of the stated length. "A new customer created for this test" means a throwaway account created through the API and deleted afterwards. The same address /notes/app shows a welcome page to visitors and My Notes to signed-in users, so "signed in" is proven by the + Add Note button, not by the address.

## Test Scenarios

### 1. Signing in

**Seed:** `tests/seed.spec.ts`

#### 1.1. signing in with a correct email and password opens My Notes @smoke @destructive

**File:** `tests/login/signing-in.spec.ts`

**Steps:**
  1. Open the login page as a new customer created for this test
    - expect: The "Login" heading is visible
  2. Type the customer's email into Email address
  3. Type the customer's password into Password
  4. Click the Login button
    - expect: The address is /notes/app
    - expect: The "+ Add Note" button is visible
    - expect: The text "You don't have any notes in all categories" is visible

#### 1.2. pressing Enter in the password field submits the form @regression

**File:** `tests/login/signing-in.spec.ts`

**Steps:**
  1. Open the login page
  2. Type a made-up email into Email address
  3. Type a made-up password of 10 characters into Password
  4. Press Enter
    - expect: The message "Incorrect email address or password" appears, which shows the form was sent

#### 1.3. a signed-in user is still signed in after reloading the page @regression @destructive

**File:** `tests/login/signing-in.spec.ts`

**Steps:**
  1. Open the login page as a new customer created for this test
  2. Log in with the customer's email and password
    - expect: The "+ Add Note" button is visible
  3. Reload the page
    - expect: The address is /notes/app
    - expect: The "+ Add Note" button is still visible

#### 1.4. opening the login page while signed in goes to My Notes @regression @destructive

**File:** `tests/login/signing-in.spec.ts`

**Steps:**
  1. Open the login page as a new customer created for this test
  2. Log in with the customer's email and password
    - expect: The "+ Add Note" button is visible
  3. Go to /notes/app/login
    - expect: The address is /notes/app
    - expect: The "+ Add Note" button is visible
    - expect: The Email address field is not shown

### 2. Rejected logins

**Seed:** `tests/seed.spec.ts`

#### 2.1. a login that matches no account is refused with an error message @smoke

**File:** `tests/login/rejected-logins.spec.ts`

**Steps:**
  1. Open the login page
  2. Type a made-up email into Email address
  3. Type a made-up password of 10 characters into Password
  4. Click the Login button
    - expect: The message above the form reads exactly "Incorrect email address or password"
    - expect: The address is still /notes/app/login
    - expect: Both fields still contain what was typed
  5. Go to /notes/app
    - expect: The "Welcome to Notes App" heading is visible (the visitor is not signed in)
    - expect: There is no "+ Add Note" button

#### 2.2. the error message can be closed @regression

**File:** `tests/login/rejected-logins.spec.ts`

**Steps:**
  1. Open the login page
  2. Log in with a made-up email and password
    - expect: The message "Incorrect email address or password" is visible
  3. Click the close (x) button on the message
    - expect: The message is gone
    - expect: The Email address field still contains the made-up email

### 3. Form validation

**Seed:** `tests/seed.spec.ts`

#### 3.1. submitting an empty form asks for the email and the password @regression

**File:** `tests/login/form-validation.spec.ts`

**Steps:**
  1. Open the login page
  2. Click the Login button
    - expect: "Email address is required" appears under Email address
    - expect: "Password is required" appears under Password
    - expect: The address is still /notes/app/login
    - expect: No "Incorrect email address or password" message is shown

#### 3.2. a badly written email address is rejected @regression

**File:** `tests/login/form-validation.spec.ts`

**Steps:**
  1. Open the login page
  2. Type not-an-email into Email address
  3. Type a password of 10 characters into Password
  4. Click the Login button
    - expect: "Email address is invalid" appears under Email address
    - expect: No "Incorrect email address or password" message is shown

#### 3.3. a password shorter than 6 or longer than 30 characters is rejected @regression

**File:** `tests/login/form-validation.spec.ts`

**Steps:**
  1. Open the login page
  2. Type a made-up email into Email address
  3. Type a password of 5 characters into Password
  4. Click the Login button
    - expect: "Password should be between 6 and 30 characters" appears under Password
    - expect: No "Incorrect email address or password" message is shown
  5. Replace the password with one of 31 characters
  6. Click the Login button
    - expect: "Password should be between 6 and 30 characters" appears under Password
    - expect: No "Incorrect email address or password" message is shown

#### 3.4. passwords of exactly 6 and 30 characters pass the length check @regression

**File:** `tests/login/form-validation.spec.ts`

**Steps:**
  1. Open the login page
  2. Log in with a made-up email and a password of 6 characters
    - expect: "Incorrect email address or password" appears, so the form was sent
    - expect: No password length message is shown
  3. Open the login page again
  4. Log in with a made-up email and a password of 30 characters
    - expect: "Incorrect email address or password" appears, so the form was sent
    - expect: No password length message is shown

### 4. Links

**Seed:** `tests/seed.spec.ts`

#### 4.1. Forgot password opens the password reset page @regression

**File:** `tests/login/links.spec.ts`

**Steps:**
  1. Open the login page
  2. Click the Forgot password link
    - expect: The address is /notes/app/forgot-password
    - expect: The "Reset your password" heading and the "Send me reset link" button are visible (do not click the button)

#### 4.2. Create a free account opens the register page @regression

**File:** `tests/login/links.spec.ts`

**Steps:**
  1. Open the login page
  2. Click the Create a free account! link
    - expect: The address is /notes/app/register
    - expect: The "Register" heading is visible

### 5. Phone screen and accessibility

**Seed:** `tests/seed.spec.ts`

#### 5.1. the login form fits a phone screen without sideways scrolling @regression @mobile

**File:** `tests/login/phone-screen-and-accessibility.spec.ts`

**Steps:**
  1. Open the login page on a phone or tablet
    - expect: The page content is no wider than the device screen
    - expect: The Email address field, Password field, Login button and Forgot password link are fully within the screen width

#### 5.2. the login page has no serious accessibility problems @regression @a11y

**File:** `tests/login/phone-screen-and-accessibility.spec.ts`

**Steps:**
  1. Open the login page
  2. Run the automated accessibility check (WCAG A and AA) on the whole page
    - expect: No serious or critical problems are reported

#### 5.3. the close button of the error message has a name that screen readers can announce @regression @a11y

**File:** `tests/login/phone-screen-and-accessibility.spec.ts`

**Steps:**
  1. Open the login page
  2. Log in with a made-up email and password
    - expect: The message "Incorrect email address or password" is visible
  3. Inspect the close (x) button on the message
    - expect: The button has a non-empty accessible name (for example "Close")

## Coverage notes

Covered: page main task (logging in), links inside the Notes App, form validation and length limits, error messages, staying signed in, phone screen, accessibility. "The page loads with its key parts" is already checked by `tests/login/login.page-check.spec.ts`, including that the Google and LinkedIn buttons are shown.

Left out:

- Clicking "Login with Google" and "Login with LinkedIn": they need real accounts (Do not touch).
- Sending a password reset email, and links that leave `/notes/app`.
- A wrong password on an existing account, and any account lock-out: not tried, and it is unknown whether the site locks accounts (see question 3).
- Logging out: the button is on My Notes, so it belongs to the my-notes plan.
- The register and forgot-password forms: they have their own pages.
- Double-clicking Login, the back button after logging in, and special characters in the email: not checked, and judged low value for this page.
- Load tests (Do not touch).

Test data: scenarios 1.1, 1.3 and 1.4 each create one throwaway account per browser project and delete it afterwards. They are `@destructive`, so read-only runs skip them.

Checked on 2026-12-27 (`dev`): the validation messages (empty, badly written email, passwords of 2, 5 and 31 characters), a made-up login with passwords of 6 and 30 characters, closing the error message, and the two links. Signing in with a correct account and the redirect when already signed in come from the page profile. Staying signed in after a reload (1.3) was not tried; the profile only says the session is stored in the browser.

Three scenarios are expected to fail today if you keep them as written: 5.1, 5.2 and 5.3 (questions 1, 2 and 4).

## Questions

1. On a phone the page is 502 px wide on a 393 px screen (also on the 412 px Pixel 7 emulation), so the fields and the Login button are cut off until you scroll sideways. Is this a bug? Seen only in an emulated browser; the cause was not found. If yes, scenario 5.1 stays and is marked as a possible bug. If no, delete it.

   **Note (healer, 2026-12-27):** the cause is now known (`min-width: 500px` on the site's `#core` wrapper, see "Possible bugs"). Whether it is a bug is still your decision.

2. The close button of the error message has no accessible name, so a screen reader cannot say what it does. Is this a bug? If yes, scenario 5.3 stays. If no, delete it.

3. May we add a scenario for a wrong password on an existing account? It would use a throwaway account created only for that test, never the shared run account, with one wrong attempt per run and browser. Expected message according to the docs: "Incorrect email address or password".

4. The automated accessibility check reports two serious problems on the login page as it loads, so scenario 5.2 would fail today:
   - Low colour contrast on "Buy us a coffee", "Login with Google" and the "Expand Testing" footer link.
   - The "Practice" logo link at the top is announced as "SUT", which does not match the text shown.

   Only "Login with Google" is part of the login form. The others are on the shared site around the app, which the overview puts out of scope. Should 5.2 check the whole page (as written), or leave out the site header, coffee banner and footer? Even then, the Google button would still fail: is that a bug?

5. The overview gives the 6 to 30 character password rule for the register form only. The login page applies the same rule. Is that intended? Scenarios 3.3 and 3.4 assume it is.

## Possible bugs

Not confirmed: questions 1, 2 and 4 above are still open. Each test is marked as an expected failure on the projects listed under "Seen on" only. The `edge` and `chrome-stable` projects were not run.

### Scenario 5.1: the login form fits a phone screen without sideways scrolling
- **Expected (plan):** the page content is no wider than the screen, and the fields, Login button and Forgot password link are fully within it.
- **Actual:** the content is 502 px wide on a 412 px screen (Pixel 7) and a 393 px screen (iPhone 15). The fields, button and link end at x = 454. The site's wrapper around the app (`#core`) has the style `min-width: 500px`; with that one rule switched off in a trial run, the page was 412 px wide on the Pixel 7 emulation. A narrow desktop browser window (412, 393 and 360 px, no phone emulation) is also 502 px wide.
- **Steps to reproduce:** open `/notes/app/login` on a phone, or in a browser window narrower than 500 px, and scroll sideways.
- **Seen on:** mobile-chrome / mobile-safari, 2026-12-27. Passes on tablet. Emulated devices only, not a real phone.

### Scenario 5.2: the login page has no serious accessibility problems
- **Expected (plan):** no serious or critical problems on the whole page.
- **Actual:** two serious problems. `color-contrast`: "Buy us a coffee" (3:1), "Login with Google" (4.24:1), "Expand Testing" footer link (4.26:1). `label-content-name-mismatch`: the "Practice" logo link is announced as "SUT".
- **Steps to reproduce:** open `/notes/app/login` and run the axe check (WCAG A and AA).
- **Seen on:** desktop-chrome / desktop-firefox / desktop-safari / mobile-chrome / mobile-safari / tablet, 2026-12-27.

### Scenario 5.3: the close button of the error message has a name that screen readers can announce
- **Expected (plan):** the close (x) button has a non-empty accessible name.
- **Actual:** the name is empty.
- **Steps to reproduce:** log in with a made-up email and password, then inspect the x button on the error message.
- **Seen on:** desktop-chrome / desktop-firefox / desktop-safari / mobile-chrome / mobile-safari / tablet, 2026-12-27.

## Changes after review

- Scenario 2.2: when a phone browser has shifted the view sideways, the x button is now tapped at its on-screen position instead of using Playwright's click (healer, 2026-12-27), because the click checks a spot beside the button there and gives up although nothing covers it. The steps and expected results are unchanged.
