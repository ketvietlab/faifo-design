---
title: "Accessibility"
description: "What the components guarantee, and what remains the application's part."
group: "Foundations"
order: 8
---

## What components guarantee

- **Native semantics.** A button is a `button`, a navigation is a link, a form submits. Tabs,
  filters and pagers are links with a URL, so they work with the keyboard, with a screen reader
  and without JavaScript.
- **Names and associations.** `Field` connects label, help and error to its control. An
  `IconButton` requires a label. A table keeps its caption, header cells and row headers.
- **Focus.** Every interactive element has a visible focus indicator from
  `--faifo-focus-border` and `--faifo-focus-ring`. Dialogs trap focus and return it to the
  control that opened them; a `Peek` and a `Dock` are non-modal and take no focus.
- **State in more than colour.** A tone always comes with a label or an icon. A selected row has
  `aria-selected`, a current item `aria-current`, an invalid control `aria-invalid`.
- **Contrast.** Semantic text colours are chosen for AA contrast on the surfaces they belong to,
  in both themes. Tests hold secondary and muted text, placeholders, table headers and the text of
  every tone at 4.5:1 or more on their fills.
- **Motion.** Transitions are short, and their durations collapse under
  `prefers-reduced-motion: reduce`.

## What the application provides

- Translated labels for every control, including the ones only assistive technology reads.
- A sensible heading outline: `Text` separates the visual role from the element so the outline
  can be correct.
- Errors written as a next step, returned from the server and passed to the field that caused
  them.

## Forced colours

{{readme:Forced colours}}

## Popups

{{readme:Popups close on an outside click and on Escape}}
