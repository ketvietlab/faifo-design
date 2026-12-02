---
title: "RelationPicker"
description: "Choose a related record, with search and create."
category: Data Entry
order: 7
sources:
  - forms/relation-picker
  - interactions/relation-select
specimens:
  - form-controls/relation-picker
  - interactions/relation-select
readme:
  - Relation pickers
  - RelationSelect field validation
---
`RelationPicker` renders the choice of a related record from results the application has already
filtered by permission; it performs no lookup itself. `relationSelect` is the ketjs-view island for
the same job: it owns its state, searches a manager function as the reader types, and can create a
record in place.

In React, use `RelationSelectIsland` to [mount the standalone island](/develop/react/#mount-stateful-islands).

## When to use

- Use it for a field that points at another record: a customer, a product, a warehouse.
- With only `options` and no manager, the island is a local autocomplete over the options given.
- The island debounces, cancels stale requests and shows an error with a retry.
- When a reader may add the record they are looking for (a new unit, say), give the manager a
  `saveFunction` and `fields`: typing a name offers **Create “name”** after the matches, and the
  arrow keys and Enter reach it without leaving the search.
