---
title: "Combobox"
description: "Searchable single choice, multiple choice and tags."
category: Data Entry
order: 4
sources:
  - forms/combobox
specimens:
  - form-controls/comboboxes
---
`Combobox` chooses one option from a list the reader can search. `MultiCombobox` chooses several,
and `TagPicker` shows the chosen values as tags. The query, the open state and the selected values
are controlled by the URL or by application state.

## When to use

- Use it when a `Select` would be too long to scan.
- The options are data the application provides. For records fetched from a server as the reader
  types, use `RelationPicker`.

## From a page script

`comboboxParts` finds the control around a node, for `Combobox` and `RelationSelect` alike:

```ts
import { comboboxParts } from 'faifo-design'

form.addEventListener('keydown', (event) => {
  // Enter belongs to the open list, not to the form.
  if (event.key === 'Enter' && comboboxParts(event.target)?.open) event.stopPropagation()
})
```
