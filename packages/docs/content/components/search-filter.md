---
title: "SearchFilter"
description: "Search, filter, group and saved searches in one control."
category: Data Entry
order: 12
sources:
  - interactions/search-filter
specimens:
  - interactions/search-filter
  - interactions/search-filter-expanded
  - interactions/search-filter-list-chrome
  - interactions/search-filter-presets
  - interactions/search-filter-number-locale
readme:
  - Expanded SearchFilter
  - Why a search applies, and dropping one
  - Numbers in the language of the reader
---
`searchFilter` is a ketjs-view island that owns the query of a collection: free text, filter rules,
grouping and favourites, shown as chips that can be removed one by one. `createSearchFilterView`
renders the same control on the server.

In React, use `SearchFilterIsland` to [mount the standalone island](/develop/react/#mount-stateful-islands).

## When to use

- Use it as the query slot of a `ListChrome` for collections with many facets.
- Offer only the presets a collection supports; custom rules, grouping and favourites are omitted
  when they are not configured.
- Set `numberLocale` when readers type numbers in a language other than the plain decimal form, such as
  Vietnamese "28.600,5".
