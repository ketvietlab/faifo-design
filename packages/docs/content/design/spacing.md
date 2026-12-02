---
title: "Spacing and size"
description: "One spacing scale, control heights and the radii of each level."
group: "Foundations"
order: 4
---

Spacing is a single 4-pixel scale with half steps for tight places. A component uses it for its
inside; a parent `Stack`, `Inline` or `Grid` uses it for the gaps between its children.

## Spacing by level

Deeper is tighter. Each level has a named token, so a region does not invent its own inset.

| Where | Token | Desktop value |
| --- | --- | --- |
| Between regions of a page | `--faifo-layout-gap`, `--faifo-gap-section` | 12px |
| Page side padding | `--faifo-page-padding-x` | 12px |
| Inside a working surface | `--faifo-surface-inset` | 16px |
| Heading to its content | `--faifo-surface-head-gap` | 8px |
| Between form rows | `--faifo-gap-form-row` | 16px |
| Between form columns | `--faifo-gap-form-column` | 24px |
| Between controls in a row | `--faifo-gap-control` | 8px |

On a phone `--faifo-layout-gap` drops to 8px and `--faifo-surface-inset` to 12px; pages keep the
same gutter on every side of their content.

## Controls

A default action is as high as an input, so a button lines up with the field beside it.

| Size | Token | Value |
| --- | --- | --- |
| Default control | `--faifo-control-height` | 32px |
| Compact | `--faifo-control-height-compact` | 28px |
| Touch target | `--faifo-touch-target` | 44px |
| Table row | `--faifo-table-row-height` | 40px |

`data-density="compact"` or `data-density="comfortable"` on a `data-faifo-design` scope shifts
the density tokens for everything inside it.

## A control as wide as its value

{{readme:A control as wide as its value}}

## Shape

Radii grow with the level: `--faifo-radius-xs` and `-sm` for small marks and controls inside
rows, `--faifo-control-radius` for controls, `--faifo-radius-md` and `-lg` for surfaces and
overlays, `--faifo-radius-full` for pills.

{{tokens:Shape}}

## Spacing tokens

{{tokens:Spacing}}

## Dimension tokens

{{tokens:Dimensions}}
