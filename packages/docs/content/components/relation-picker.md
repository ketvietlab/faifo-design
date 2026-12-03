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
  `saveFunction` and `fields`. Typing a name offers **Create “name”** after the matches, and the
  arrow keys and Enter reach it without leaving the search.
- When the save function may create a record but not rename one, set `editable: false` on the
  manager. The **More** dialog keeps **Create** and **Select** and shows no **Edit** on its rows;
  a row with nothing else to offer (no `removeFunction`) shows no row menu at all.
- With local options, pass `onCreate(query)` to `createRelationSelectView`, `mountRelationSelect`,
  or `RelationSelectIsland` and set `labels.createNamed` to a label such as `Create “{query}”`.
  A single picker offers the command for a nonempty name with no exact match. Return the new option to
  add and select it, or return a promise for the option when creation needs a server call. If the
  search or selection changes or the picker closes while creation is pending, the successful result
  still joins the available options and the current selection is preserved.
- If creation fails, the open picker shows the error. Changing the search, selecting an option,
  or closing the picker clears that feedback.

## Accessibility

- A single picker is a select-only combobox: its trigger has `role="combobox"`, `aria-expanded`,
  `aria-haspopup="listbox"` and `aria-controls` pointing at the option list. Its accessible name is
  the field's `ariaLabel`, referenced with `aria-labelledby`, and its text is the chosen record, or
  the `choose` label when nothing is chosen, so a screen reader announces both the field and its value.
  Tests find it with `getByRole('combobox', { name: ariaLabel })`. The option list it opens is
  named by the same label through `aria-labelledby`, so `getByRole('listbox', { name: ariaLabel })`
  finds it.
- A multiple picker in the `list` presentation keeps its **add** button named by `ariaLabel`; the
  `tags` presentation is a combobox around its text input.
