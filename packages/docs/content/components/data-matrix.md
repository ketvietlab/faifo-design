---
title: "DataMatrix"
description: "Compare the same dimensions across ordered rows."
category: Data Display
order: 10
sources:
  - data-display/matrix
specimens:
  - data-operations/data-matrix
---
`DataMatrix` compares the same dimensions across ordered records or checkpoints. The matrix owns
table semantics, the sticky row identity and horizontal containment; the application owns cell
content and workflow actions.

## When to use

- Use it when rows and columns are both dimensions: periods by measure, variants by attribute.
