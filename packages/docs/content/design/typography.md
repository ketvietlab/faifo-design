---
title: "Typography"
description: "Porto Faifo Sans and Mono, the type scale and the roles that use it."
group: "Foundations"
order: 3
---

Interface and display text use **Porto Faifo Sans** with automatic optical sizing, and Inter as
the fallback. Code uses **Porto Faifo Mono** with the platform monospace as its fallback. The
bundled fonts cover Vietnamese and the ₫ sign, are licensed under SIL OFL 1.1, and are embedded
in `faifo-design/styles.css`, so a page needs no font route.

:::note[Content security policy]
A page that loads the bundled stylesheet must allow `data:` in `font-src`, because the WOFF2
files are embedded in `@font-face` rules.
:::

## Roles, not sizes

An application does not choose a font size. It chooses a component, and the component names the
role of each piece of text. `Text` applies a role directly when you compose your own markup:

```tsx
import { Text } from 'faifo-design'

export const Title = () => (
  <Text as="h2" variant="headingLg">
    Receipts waiting for a bill
  </Text>
)
```

The role is independent of the element: `as` follows the document outline, `variant` follows
the design. Heading sizes are pinned by level through tokens, so the application passes words.

## Scale

The base interface size is 13 pixels on a 20 pixel line. Numbers in tables are tabular and
right-aligned by their column.

| Token | Size | Line |
| --- | --- | --- |
| `--faifo-text-2xs` | 11px | `--faifo-line-2xs` 12px |
| `--faifo-text-xs` | 12px | `--faifo-line-xs` 16px |
| `--faifo-text-sm`, `--faifo-text-base` | 13px | `--faifo-line-sm` 20px |
| `--faifo-text-md`, `--faifo-text-lg` | 14px | `--faifo-line-md` 20px |
| `--faifo-text-xl` | 20px | `--faifo-line-xl` 24px |
| `--faifo-text-2xl` | 24px | `--faifo-line-2xl` 32px |
| `--faifo-text-3xl` | 30px | `--faifo-line-3xl` 40px |
| `--faifo-text-4xl` | 36px | `--faifo-line-4xl` 48px |

Weights are `--faifo-weight-normal` (400), `-medium` (500), `-semibold` (600) and `-bold` (700).
The system applies no global negative tracking.

## Machine text

{{readme:Code blocks}}

## Typography tokens

{{tokens:Typography}}
