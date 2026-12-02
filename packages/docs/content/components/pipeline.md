---
title: "Pipeline"
description: "The stages of a process and the work in each."
category: Data Display
order: 17
sources:
  - patterns/pipeline
specimens:
  - patterns/pipeline
---
`Pipeline` reads a process left to right: its stages and how many items sit in each. A later stage
may hold more than the one before it.

## When to use

- Use it to show where work is waiting across a process.
- It is not a `Progress` (how far along one task is) nor a `StagePath` (which stage one record is
  in).
