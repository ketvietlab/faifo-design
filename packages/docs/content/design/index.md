---
title: "Design values"
description: "What Faifo Design is for, and the decisions that follow from it."
group: "Introduction"
order: 1
---

Faifo Design is the interface language of operational software: the screens people keep open all
day to take orders, receive stock, reconcile a bank statement or close a period. Those screens
are dense, repeated thousands of times, and judged by how little they get in the way.

## What it optimizes for

- **Scanning before reading.** A list is compared row against row, so numbers are tabular and
  aligned, statuses are short labels with a tone, and nothing decorative competes with the data.
- **Density with rhythm.** Interface text is 13 pixels and a control is 32 pixels high. Density
  works because spacing comes from one scale and the same role has the same distance everywhere.
- **One boundary, not many.** A working region has one frame between it and the canvas. Groups
  inside it are separated by space, a heading or a hairline, never by another box.
- **State you can link to.** A filter, a tab, a selected period and an open record are part of
  the URL. A screen survives a reload, Back, and being sent to a colleague.
- **HTML that works first.** A page is rendered on the server and is usable before any script
  runs. Scripts add what HTML cannot express; islands hold state only where a screen needs it.

## Three levels

Everything a component draws sits on one of three levels, and a component knows its level from
where it renders:

| Level | What it is | Examples |
| --- | --- | --- |
| Canvas | The page behind the work | The grey page background, a board, a dashboard |
| Working surface | A region the reader works in | `Surface`, a table on the canvas, a record body |
| Overlay | Content above the page | `ModalSheet`, `Dialog`, menus, popovers, toasts |

The [layout rules](/design/layout/) turn these levels into concrete decisions, and
[elevation](/design/elevation/) gives each overlay its place in one layer scale.

## Who decides what

A component owns its markup, its `data-ui` hooks and `fd-` classes, its labels and associations, its inside
spacing, its type and its responsive behaviour. The parent layout owns the gaps between
siblings. An application supplies translated content, data, permissions, URLs and callbacks.
It does not rebuild a component, and it does not restyle one.

When a component cannot express what a screen needs, the component changes: reuse, then
compose, then extend, then add. A local override is not an extension.

## The brand

{{readme:Logo}}
