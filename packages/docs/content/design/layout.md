---
title: "Layout rules"
description: "Eight rules, L1 to L8, that decide levels, boundaries, spacing and ownership."
group: "Foundations"
order: 7
---

Code comments, the layout audit and the agent skill cite these rules by number. Components and
the audit enforce them; an application follows them by choosing the right component rather than
by writing CSS.

{{readme:Layout rules}}

## Choosing a page pattern

| The screen is | Use |
| --- | --- |
| A full collection | [`ListPage`](/components/list-page/) |
| One durable record | [`RecordPage`](/components/record-page/) |
| A board, a schedule or a queue beside its item | [`WorkspacePage`](/components/workspace-page/) |
| A first look at one item of a spatial view | [`Peek`](/components/peek/) |
| A record or picker over the current page | [`ModalSheet`](/components/modal-sheet/) |
| A question before a hard-to-undo action | [`ConfirmDialog`](/components/dialog/) |

## Stacks and local scrolling

{{readme:Stack and local scrolling}}
