---
title: "Filters and saved views"
description: "URL-driven search, filter, sort and view settings."
category: Data Entry
order: 13
sources:
  - data-operations/list-controls
specimens:
  - data-operations/collection-controls
  - data-operations/saved-views
---
`SearchBar`, `FilterBar`, `AppliedFilters`, `SortMenu`, `SavedViews` and `ViewSettings` are the
controls of a collection. Each one links to a canonical URL and preserves the query state it does
not own; `withQueryState` builds those URLs.

## When to use

- Use them when a collection is rendered on the server and its state lives in the URL.
- The application owns persistence and permission for saved views; the components carry version
  tokens.
