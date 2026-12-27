# App overview

<!--
  Fill this in before running the agents. Plain sentences are fine.
  The agents read it to understand what "correct" looks like, so they
  test real business rules instead of guessing.
  Replace the hint comments with your own text as you go. Leave a section empty if it does not apply.
-->

## What the app is

<!-- One or two sentences. Example: "A web portal where clients of an investment firm view statements and download tax documents." -->

## Who uses it

<!-- User roles and what each one can do. Example:
- Guest: can browse products and search
- Customer: can buy, see order history, edit profile
- Admin: manages products and users (not covered by these tests)
-->

## Test accounts

<!-- Can visitors create their own account (sign up)? If yes, the framework creates a throwaway
account for every run and deletes it afterwards, so there is nothing to maintain. Say whether
sign-up needs an email link, a CAPTCHA or an invite (then it can't), and whether there is a
sign-up API. Accounts that can't be created (admin, a customer with order history) go in .env.
Never write passwords here.
Example: "Customers can sign up at /signup (no email check). Admin: ADMIN_EMAIL / ADMIN_PASSWORD in .env" -->

## Main user flows

<!-- The 3 to 10 things users do most, most important first. These become @smoke tests. Example:
1. Search for a product and open its page
2. Add a product to the cart and check out
3. Log in and see order history
-->

## Business rules

<!-- Rules a tester must know, the kind that are not visible on screen. Examples:
- Orders over $100 get free shipping
- A password needs at least 8 characters, one number and one symbol
- After 3 failed logins the account is locked for 15 minutes
-->

## Do not touch

<!-- Anything tests must never do, even on a test environment. Examples:
- Never complete a real payment (use the "test card" only)
- Never submit the "Contact sales" form: it emails a real team
- Never delete the shared demo account
-->

## Known issues

<!-- Bugs the team already knows about, so agents don't report them again. Link tickets if you have them. -->

## Environments

<!-- Optional. Which environment the agents should explore (normally the one in TEST_ENV), and anything odd about it. Example: "Staging resets its data every night at 2am." -->

## Glossary

<!-- Optional. Words your team uses that an outsider would not know. Example: "PO = purchase order, not page object". -->
