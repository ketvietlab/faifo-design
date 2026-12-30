---
title: "Typography"
description: "Porto Faifo Sans and Mono, the type scale and the roles that use it."
group: "Foundations"
order: 3
---

Interface and display text use **[Porto Faifo Sans](https://portofaifo.com/sans/)** with
automatic optical sizing, and Inter as the fallback. Code uses
**[Porto Faifo Mono](https://portofaifo.com/mono/)** with the platform monospace as its fallback. The
bundled fonts cover Vietnamese and the ₫ sign, are licensed under SIL OFL 1.1, and are embedded
in `faifo-design/styles.css`, so a page needs no font route.

A page that serves the fonts as files paints before they arrive. Until then text is drawn by a
platform font fitted to the brand face: `Porto Faifo Sans Fallback` and
`Porto Faifo Mono Fallback` sit directly after the brand families in `--faifo-font-sans` and
`--faifo-font-mono`, with the brand face's average advance, ascent and descent. Lines keep their
breaks and their baseline when the brand face replaces them, and a host does nothing for it.

:::note[Content security policy]
A page that loads the bundled stylesheet must allow `data:` in `font-src`, because the WOFF2
files are embedded in `@font-face` rules.
:::

## Porto Faifo

The typefaces come from [Porto Faifo](https://portofaifo.com/), an open type collection for
digital interfaces with full Vietnamese support. It has three parts made as one system, and the
whole collection is published under the SIL Open Font License 1.1 for personal and commercial
use.

| Part | What the collection provides | Its role here |
| --- | --- | --- |
| [Porto Faifo Sans](https://portofaifo.com/sans/) | One variable font for interfaces and longer reading: weight 300–900, from Light to Black, and optical size 8–72 for small text through display, with tabular and proportional figures | Interface, reading and display text |
| [Porto Faifo Mono](https://portofaifo.com/mono/) | A fixed-width companion at 0.576 em a cell, in weights 400 and 500; Vietnamese letters, digits and spaces share one grid | Code and aligned figures |
| [Porto Faifo Symbols](https://portofaifo.com/symbols/) | 322 interface symbols drawn to match the strokes of the typefaces | Every [icon](/design/icons/) |

The figures are the ones the collection states for its version 1.1.0. Specimens, a symbol search
and the downloads are on [portofaifo.com](https://portofaifo.com/); the source and the releases
are on [GitHub](https://github.com/ketvietlab/porto-faifo). The package bundles the two typefaces
as WOFF2 and records the exact revision in its
[font provenance](https://github.com/ketvietlab/faifo-design/blob/main/packages/faifo-design/src/foundations/fonts/README.md).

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

An application can move this scale one step up with `data-type-scale="large"` on its root element;
see [Typography](/components/typography) for the sizes and what follows them.

## Machine text

{{readme:Code blocks}}

## Typography tokens

{{tokens:Typography}}
