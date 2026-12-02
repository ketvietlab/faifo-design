---
title: "StagePath"
description: "Where one record stands in its process."
category: Navigation
order: 5
sources:
  - record/stage-path
specimens:
  - record-workspace/stage-path
---
`StagePath` shows the steps of a process for one record: passed steps carry a check, the current one
is filled, and a closed outcome takes its tone. On a narrow width the path folds to the current
step's name.

## When to use

- Use it at the top of a record whose workflow has named stages.
- It carries no numbers. To count the work sitting in each stage of a process, use `Pipeline`.
- For how far along one task is, use `Progress`.
