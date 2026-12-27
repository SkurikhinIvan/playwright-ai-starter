---
agent: page-explorer
description: "Step 1 for a page: explore it and write its profile, page object and page check test"
---

<!-- Generated from ai/commands/explore-page.md by "npm run agents:build". Edit that file, not this one. -->

Explore one page:

- Page name: `${input:page:Page name, for example home or order-history}`
- URL: `${input:url:URL path, for example / or /account/orders}` (if empty, look it up in `knowledge/pages/index.md`)

Write the page profile, the page object and its fixture, and the page check test, then run the checks. If the page name is missing, ask for it before starting.
