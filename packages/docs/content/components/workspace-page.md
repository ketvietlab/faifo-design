---
title: "WorkspacePage"
description: "An operational canvas: flow, board or master-detail."
category: Page Patterns
order: 3
sources:
  - patterns/workspace-page
specimens:
  - application-structure/workspace-flow
  - application-structure/workspace-canvas
  - record-workspace/workspace-master-detail
wide:
  - application-structure/workspace-flow
  - application-structure/workspace-canvas
  - record-workspace/workspace-master-detail
---
`WorkspacePage` is one operational canvas. In flow mode metrics, process state and exception lists
sit on one grey canvas; in canvas mode the main content scrolls horizontally without changing the
shell; with a `master` it becomes a queue beside the item being worked on.

## When to use

- Use it for spatial or master-detail work: boards, schedules, reconciliation queues.
- Each item of a queue keeps its own URL.
- The split wraps by the space available, not by a viewport breakpoint.

## Supplemental context

Pass supplemental content to the enclosing `AppShell` through `rightRail`. The flow and canvas
examples use the same 18rem panel. When the shell's main region is narrower than 58rem, **Open context**
reveals the panel over the right edge of the work surface. **Close context** or Escape closes the
panel and returns focus to the toggle. The work surface keeps its full width in either state.

`WorkspacePage.context` supplies the page's location strip. Use the shell's `rightRailLabels` to
translate the panel name and the open and close labels.
