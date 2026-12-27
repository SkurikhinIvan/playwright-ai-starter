# Your page objects

One file per page or screen, named `<page>.page.ts`. Shared pieces (header, modals, tables) go in `../components/`.

Rules (full list in `knowledge/conventions.md`):

- Locators and actions only. Business assertions stay in tests.
- Locators in this order: `getByRole` → `getByLabel` → `getByText` → `getByTestId` → CSS (last resort).
- Wrap actions in `step()` so reports read like plain English.

See `examples/toolshop/pages/` for working examples.
