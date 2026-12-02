---
title: "Icons"
description: "Porto Faifo Symbols: one family, three optical sizes."
group: "Foundations"
order: 6
---

`Icon` draws from **Porto Faifo Symbols**, bundled with the package. Each symbol has its own
drawing at 16, 20 and 24 pixels, so a small icon is not a large one scaled down, and every
drawing sits on the pixel grid.

```tsx
import { Icon } from 'faifo-design'

export const Mark = () => <Icon name="package" size="small" tone="muted" />
```

## Rules

- One family, one size per context. `small` (16px) inside dense rows and compact controls,
  `default` (20px) beside interface text, `large` (24px) for a standalone mark.
- An icon inherits the colour of its text. A `tone` is for meaning, not decoration.
- An icon beside a label is decoration and is hidden from assistive technology. An icon that
  stands alone needs a `label`, or better, an `IconButton` that owns the name and the hit area.
- Icons describe the interface. A person is an `Avatar`; an object's picture is a `Thumbnail`.

## All symbols

The name under each symbol is the `name` prop.

{{icons}}
