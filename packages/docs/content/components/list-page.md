---
title: "ListPage"
description: "The baseline for a collection screen."
category: Page Patterns
order: 1
sources:
  - patterns/list-page
  - patterns/list-chrome
specimens:
  - patterns/list-page
  - patterns/list-chrome
  - patterns/csr-search-link
wide:
  - patterns/list-page
readme:
  - Several values under one name in a list form
---
`ListPage` fixes the order and rhythm of a collection screen: identity with the primary action, URL-
driven controls, tool actions, then the records. `ListChrome` is the row of search, filters and view
switch; `BulkActions` appears while rows are selected and `PagerBar` pages the result.

## When to use

- Use it for every full collection: orders, products, customers.
- The application owns the translated copy, the controls' URLs and the records.
- While a read is pending the page announces the busy state and dims the retained results.
