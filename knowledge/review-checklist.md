# Review checklist

The agents stop at three points so a person can check their work. It takes about 5 minutes each time and saves hours of fixing tests built on a wrong assumption.

## 1. After `/explore-page`: page profile and page object

Open `knowledge/pages/<page>.md` and `src/app/pages/<page>.page.ts`.

- [ ] The profile lists everything you'd expect on this page. Nothing important is missing (for example, a hidden menu or a second tab)
- [ ] "Behaviors observed" matches how the app really works
- [ ] "Questions for the team": answer them in the profile, or add the answers to `knowledge/app/overview.md`
- [ ] Locators use roles, labels or test ids, not long CSS paths or XPath
- [ ] Method names read like things a user does (`search`, `addToCart`), not like code (`clickButton3`)
- [ ] Login or sign-up page: `npx playwright test --project=setup` passes, and the report says which account it used (created or from `.env`)
- [ ] The page check test passes: `npm run test:<page> -- --project=desktop-chrome`

## 2. After `/plan-page`: the test plan

Open `specs/<page>.plan.md`.

- [ ] Every main task of the page has at least one scenario
- [ ] Validation and error cases are there, not just happy paths
- [ ] The expected results are what the business wants, not just what the app does today
- [ ] Priorities make sense: only the most important 1 to 3 scenarios are `@smoke`
- [ ] Anything that changes data is tagged `@destructive`
- [ ] Nothing breaks `knowledge/guardrails.md` (payments, real emails, shared accounts)
- [ ] "Questions" are answered

Edit the plan freely: delete scenarios, add your own, fix expected results. When you're happy, change the line `Status: draft` to `Status: approved`. The generator won't start until you do.

## 3. After `/generate-tests` and `/heal-tests`: the tests

Run them where you can watch: `npm run test:ui`, then pick `tests/<page>`.

- [ ] Each test matches its scenario in the plan (the step comments make this easy)
- [ ] Tests use page objects and fixtures (`homePage.search(...)`), not raw `page.click(...)`
- [ ] Assertions check something meaningful (a result, a message, a URL), not just "the page is visible"
- [ ] No hard-coded values that will change tomorrow (today's date, a live price, a count of products)
- [ ] They pass on desktop and mobile: `npm run test:<page> -- --project=desktop-chrome --project=mobile-chrome`
- [ ] `npm run plan:check -- <page>` shows every scenario covered and no test without a scenario
- [ ] Read `## Changes after review` in the plan: every change an agent made to a scenario has a reason you agree with
- [ ] Open questions in the plan are answered (or still really open)
- [ ] Every possible bug (`test.fail` with a `possible bug` annotation) has a comment and a matching entry under "Possible bugs" in the plan. Check each one: real bug (file it) or plan mistake (fix the plan, then `/heal-tests`)
- [ ] Any `test.fixme` says why the test can't run here

Then commit. The page is done: pick the next one in `knowledge/pages/index.md`.
