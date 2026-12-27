# <Page name>

| | |
|---|---|
| URL | `/path` |
| Needs login | no / yes (which role) |
| Page object | `src/app/pages/<page>.page.ts` (`<pageName>Page` fixture) |
| Explored | YYYY-MM-DD, `<TEST_ENV>`, desktop + mobile |

## Purpose

What a user comes to this page to do, in one or two sentences.

## Regions

The main parts of the page, top to bottom (header, search bar, results list, filters, footer…). Shared parts that appear on other pages too are marked **(shared)** and live in `src/app/components/`.

## Elements

Every element a user can see or use. `Locator` is exactly what the page object uses.

| Region | Element | Type | Locator | Notes |
|---|---|---|---|---|
| Header | Search box | input | `getByRole('searchbox', { name: 'Search' })` | Placeholder "Search products" |

## Behaviors observed

What happened when each element was used during exploration. Facts only, no guesses.

- Typing "pliers" and pressing Enter shows 3 results and the caption "Searched for: pliers".

## Forms and validation

For each form: fields, which are required, and the messages seen for empty or wrong input.

## Links out

| Link or button | Goes to |
|---|---|

## Dynamic content

Anything that changes between visits or loads late: lists from a database, prices, dates, ads, carousels, cookie banners, chat widgets.

## Mobile differences

What moves, hides or changes on a phone screen (menu behind a button, filters in a drawer…).

## Not explored on purpose

Actions skipped because of `knowledge/guardrails.md` or `app/overview.md` "Do not touch" (payments, emails, deletes…).

## Questions for the team

Things the app does that might be bugs, or behavior the docs don't explain.

Write the answer next to a question as soon as anyone (a person or an agent) learns it: `**Answer (who, date):** ...`.

## Observations

Things that are not bugs, but a person may want to look at: slow responses, pages that stay visible after logout when you press Back, missing security headers, odd redirects. Facts only.
