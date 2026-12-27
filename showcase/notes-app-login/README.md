# Showcase: the login page of a real app

This folder is the output of one run of the agent workflow, copied as it was produced. The AI agents automated the **login page of the [Expand Testing Notes App](https://practice.expandtesting.com/notes/app)**, a public practice app, starting from an empty copy of this framework. A person reviewed and approved the plan before any test was written.

It is here so you can see what the framework produces without running anything. It is not part of the template: the downloadable zip leaves it out.

## What came out of one page

| | |
|---|---|
| Plan scenarios | 15, in 5 groups |
| Covered by tests | 15 of 15 |
| Test files | 5, plus a page check |
| Browsers and devices | Chrome, Firefox, Safari, Pixel 7, iPhone 15, iPad Pro |
| Test accounts | A new one per run, created and deleted through the app's API |
| Possible bugs found | 3 (below) |

## Read it in this order

1. [`knowledge/app/overview.md`](knowledge/app/overview.md): the app description a person wrote before starting. Everything else builds on it.
2. [`knowledge/pages/login.md`](knowledge/pages/login.md): what the explorer agent saw on the page: regions, elements, locators, behaviour.
3. [`src/app/pages/login.page.ts`](src/app/pages/login.page.ts): the page object. Role and label locators, one plain-English step per action.
4. [`specs/login.plan.md`](specs/login.plan.md): the test plan the person approved, with coverage notes, open questions and possible bugs.
5. [`tests/login/`](tests/login/): the generated tests. Each one names its plan scenario.
6. [`src/app/accounts.ts`](src/app/accounts.ts): throwaway accounts through the API, so no shared password exists.
7. [`src/app/fixtures.ts`](src/app/fixtures.ts), [`tests/auth.setup.ts`](tests/auth.setup.ts): page objects as fixtures and log in once per run.
8. [`knowledge/pages/index.md`](knowledge/pages/index.md): the page backlog. Login is `green`, the rest of the app is mapped and waiting.

## Possible bugs the agents reported

The agents don't hide failures. When the app behaves differently from the plan, the test stays, is marked as an expected failure, and the case goes to a person to decide.

1. **The login page scrolls sideways on phones.** The content is 502 px wide on a 393 px screen. The healer traced it to `min-width: 500px` on the site's wrapper.
2. **Serious accessibility problems** (axe, WCAG A/AA): low contrast on "Login with Google" and two links around the app, and a logo link announced as "SUT".
3. **The close button of the error message has no accessible name**, so a screen reader can't say what it does.

These are not confirmed by the site's owner. On a practice site, some may be there on purpose.

## Run it yourself

From the root of a fresh copy of the framework (after `bash setup.sh`):

```bash
cp -R showcase/notes-app-login/{env,knowledge,specs,src,tests} .
echo "TEST_ENV=dev" >> .env
npx playwright test tests/login --project=desktop-chrome
```

The tests run against the live public site and make one throwaway account per browser, which they delete afterwards. Please keep runs small: it's a free site run by one person.
