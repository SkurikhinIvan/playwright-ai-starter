# Test strategy

What "covered" means for one page, how scenarios are prioritized, and how tests are tagged. The test-planner agent uses this to decide what goes into a plan.

## What to cover on each page

Go through the page profile (`knowledge/pages/<page>.md`) and cover every item that applies:

| Area | What to test | Typical examples |
|---|---|---|
| **Page loads** | The page opens at its URL with its key content | heading, main list, no error message |
| **Main tasks** | Every task the page exists for, start to finish | search, filter, add to cart, save profile |
| **Navigation** | Each important link and button goes to the right place | logo → home, "View details" → product page |
| **Forms: valid input** | Submitting correct data works and shows the right result | success message, new item in a list |
| **Forms: validation** | Required fields, formats, lengths, limits | empty email, wrong format, too long, 0 and negative numbers |
| **Errors** | What users see when something goes wrong | wrong password (made-up email), item not found, out of stock |
| **Business rules** | Rules from `knowledge/app/` | free shipping over $100, locked after 3 failed logins |
| **State** | Things that should be remembered, or not | cart survives a reload, logout clears the session |
| **Mobile** | Anything that works differently on a phone | menu behind a button, filters in a drawer |
| **Accessibility** | One automated WCAG check per page | `expectNoA11yViolations(page)` |

Skip what doesn't apply, and say why in the plan ("No forms on this page").

## Edge cases worth checking

- Empty states: no results, empty cart, new user with no history
- Boundaries: min and max length, 0, 1, many, the largest allowed quantity
- Special characters: `O'Brien`, `ü`, emoji, `<script>` in text fields (it should show as text)
- Double actions: double-clicking submit, pressing back after submit
- Long content: very long names in lists and headings

## Priority and tags

Each scenario in a plan gets exactly one priority tag, plus any others that apply:

| Tag | Use for | Runs |
|---|---|---|
| `@smoke` | The page's main task works (1 to 3 per page) | every pull request |
| `@regression` | Everything else | nightly / before release |
| `@a11y` | Accessibility check | with regression |
| `@mobile` | Only makes sense on phones and tablets | mobile projects only |
| `@desktop` | Only makes sense on desktop | desktop projects only |
| `@destructive` | Creates, changes or deletes data | skipped when `READ_ONLY=true` |

No tag for device means the test runs on every desktop and mobile project.

## How big is a plan?

For a typical page: 3 to 15 scenarios. More than about 20 usually means the page should be split by area (for example `specs/checkout-shipping.plan.md` and `specs/checkout-payment.plan.md`). Prefer fewer, meaningful scenarios over many near-identical ones; use one data-driven test when only the input changes.

## What not to test through the browser

- Exact layout, colors and fonts (use visual testing later, not functional tests)
- Third-party widgets you don't own (chat, maps, ads): only check they appear
- Things the API tests already cover in detail: the UI test checks the user sees the result, the API test checks every field
