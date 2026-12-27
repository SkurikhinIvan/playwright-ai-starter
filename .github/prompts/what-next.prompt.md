---
agent: agent
description: "Not sure what to do? Looks at your project and tells you the next step"
---

<!-- Generated from ai/commands/what-next.md by "npm run agents:build". Edit that file, not this one. -->

Tell the user the **one next step** for building their test suite, and the exact command for it. Don't change any files unless the user asks.

Check these in order and stop at the first one that applies:

1. Run `npm run next`. If the website isn't connected yet, the next step is `npm run setup` (in the terminal).
2. If `knowledge/app/overview.md` still has only headings and hint comments, the next step is filling it in, mainly **Main user flows**, **Test accounts** and **Do not touch**. Offer to fill it in yourself if the user describes the app in a few sentences.
3. If the table in `knowledge/pages/index.md` has no rows: suggest `/map-site`. If the user already knows where to start, suggest `/explore-page login <login URL>` when the app has a login (it sets up "log in once" for every later page), otherwise `/explore-page home /`.
4. If `tests/auth.setup.ts` exists, run `npx playwright test --project=setup --reporter=line`. If it is **skipped** or fails, there is no working test account yet, and every page behind the login depends on it. The next step is giving the framework an account: either fill in `src/app/accounts.ts` so it creates throwaway accounts (explore the sign-up page, `/explore-page signup <url>`), or put a dedicated test account in `.env` (`USER_EMAIL`, `USER_PASSWORD`). See "Test accounts" in `knowledge/conventions.md`.
5. Otherwise take the first page in the table that isn't `green`. Run `npm run plan:check -- <page> --update-index` to refresh its Status (it counts plan scenarios and tests, so trust it over the table), then go by that Status:

| Status | Next step |
|---|---|
| `todo` | `/explore-page <page> <url>` |
| `explored` | Review the page profile and page object (`knowledge/review-checklist.md`, part 1), then `/plan-page <page>` |
| `planned` | Review `specs/<page>.plan.md` (part 2) and change `Status: draft` to `Status: approved` |
| `approved` | `/generate-tests <page>` |
| `generated` | `/heal-tests <page>` |
| `blocked` | Read the Notes column and explain what a person has to do |

6. If every page is `green`: suggest the next page of the main flows in the overview that isn't in the table yet (`/explore-page <page> <url>`), or `/map-site` to find more. Remind the user they can run everything with `npm test` and one page with `npm run test:<page>`, and suggest a broken-link check of the whole site once: `npm run links -- --crawl`.

Answer in this shape, nothing more:

**Next:** <what to do, one sentence>

```
<the exact command, or the file to open>
```

**Why:** <one sentence>
**After that:** <the step after, one sentence>
