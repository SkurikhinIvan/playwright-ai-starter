# App overview
 
## What the app is
 
The Notes App on Expand Testing (https://practice.expandtesting.com/notes/app): a React app where a signed-in user keeps notes, sorts them into categories, marks them completed, and searches them. It is a free public site built for practicing test automation, with a matching REST API at /notes/api.
 
Only the Notes App is in scope. The rest of the site (practice pages, tools, tips) is not part of these tests.
 
## Who uses it
 
- Visitor: sees the welcome page with "Login" and "Create an account", can register and log in
- Signed-in user: adds, edits, completes, searches, filters and deletes their own notes; edits their profile, changes their password, deletes their account
- There is no admin role
 
## Test accounts
 
Visitors can register their own account, with no email confirmation and no CAPTCHA, so the framework creates a throwaway account for every run and deletes it afterwards.
 
- Create and delete accounts through the API, not the UI (faster and more reliable):
    - `POST /notes/api/users/register` with `name`, `email`, `password` → 201
    - `POST /notes/api/users/login` with `email`, `password` → the token is in `data.token`
    - `DELETE /notes/api/users/delete-account` with the token in the `x-auth-token` header
- Use a made-up address on example.com for every new account. Never a real email address.
- Only the register page's own tests create accounts through the form.
 
## Main user flows
 
1. Register a new account
2. Log in and land on My Notes
3. Add a note (category, title, description)
4. Filter notes by category and search them
5. Mark a note completed
6. Log out
 
## Business rules
 
- Register form, all four fields required:
    - Email: must be a valid address ("Email address is invalid")
    - Name: 4 to 30 characters ("User name should be between 4 and 30 characters")
    - Password: 6 to 30 characters ("Password should be between 6 and 30 characters")
    - Confirm Password: must match ("Passwords don't match!")
- After a successful registration the page shows "User account created successfully".
- A wrong email or password at login shows "Incorrect email address or password".
- Note categories are Home, Work and Personal. The filter row has All, Home, Work and Personal.
- With no notes, My Notes says "You don't have any notes in all categories".
- Each user sees only their own notes.
- Deleting the account logs the user out with "Your account has been deleted. You should create a new account to continue."
 
## Do not touch
 
- Never use "Login with Google", "Register with Google" or the LinkedIn buttons. They need real accounts.
- Never use Forgot Password with a real email address.
- Never delete or change an account the run didn't create.
- Never follow links that leave /notes/app (the site menu, "Buy us a coffee", "Free ISTQB Mock Exams").
- No load tests. This is a free public site run by one person.
- Keep runs small: one browser while exploring, no loops of repeated sign-ups.
 
## Known issues
 
None known yet.
 
## Environments
 
There is one environment: the public site, shared by everyone who practices on it. Other people's accounts exist and the site can be slow at times.
 
The site shows Google ads. They are blocked in the test browser (`BLOCK_URLS`), so an empty gap where an ad would be is expected, not a bug.
 
Ad pop-ups can still appear now and then, sometimes covering the whole page. When one shows up:
 
- Find its close control ("X", "Close" or "Close ad", often in a top corner) and click it, then carry on where you were.
- Never click the ad itself.
- No close control? Press Escape. Still stuck? Stop and log it in `knowledge/environment-issues.md`.
- In tests, close it with one `page.addLocatorHandler` in `src/app/fixtures.ts` (see `knowledge/conventions.md`), not with checks inside each test.
 
A pop-up is a site condition, not an app bug.
 
## Glossary
 
- My Notes: the page a signed-in user lands on at /notes/app (the app's home page)
- Notes API: the REST API under /notes/api that the app uses
 