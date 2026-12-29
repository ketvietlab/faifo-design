---
title: "Colour"
description: "Semantic colour roles, tones and the surfaces of both themes."
group: "Foundations"
order: 2
---

Components never use a raw colour. They read **semantic tokens** that say what a colour is for,
and those tokens resolve to a light and a dark value from the same declaration through
`light-dark()`. A screen written against the roles below follows the theme without knowing it.

## Surfaces

In the light theme the canvas is a warm grey and surfaces are lighter than it. In the dark theme
the order is a ladder: canvas, then sidebar and rail, then panel, then control and raised
surface, each a step lighter than the one below.

| Role | Token |
| --- | --- |
| Page canvas | `--faifo-page-bg` |
| Sidebar and right rail | `--faifo-sidebar-bg`, `--faifo-right-rail-bg` |
| Working surface | `--faifo-panel-bg`, with `--faifo-panel-bg-subtle` for a tinted well |
| Raised surface and hover | `--faifo-surface-raised`, `--faifo-surface-hover` |
| Frame and divider | `--faifo-panel-border`, `--faifo-panel-divider` |
| Control and field border | `--faifo-border-default`, `--faifo-border-strong`, `--faifo-input-border` |
| Table header and rows | `--faifo-table-header-bg`, `--faifo-table-row-hover`, `--faifo-table-row-selected` |
| Control | `--faifo-interactive-bg` with `-hover`, `-active` and `-disabled` |

`--faifo-interactive-disabled` is a translucent white in the dark theme, so a disabled control
stays visible on the canvas and on a panel alike. It is not a surface colour.

Lines have two strengths. A frame or divider is the quieter one, because space and headings already
separate the groups. The border of a field or a button is stronger, because it is what shows where the
control is. Tests hold a least contrast for both against their surface, in both themes.

## Text

| Role | Token |
| --- | --- |
| Primary text | `--faifo-text-main` |
| Secondary text, labels | `--faifo-text-secondary` |
| Hints and metadata | `--faifo-text-muted` |
| Disabled | `--faifo-text-disabled` |

## Accent

The accent, `--faifo-accent`, is a quiet action blue. Primary buttons, progress, sliders and
selection marks share it. Text in the accent colour uses `--faifo-accent-text`, which keeps its
contrast in both themes. Faifo Blue `#1746ff` remains the brand reference: identity, and the
first series of a chart.

## Tones

A tone states meaning, and the label beside it says the same thing in words: colour is never the
only signal.

| Tone | Text | Background | Border |
| --- | --- | --- | --- |
| Positive | `--faifo-positive` | `--faifo-positive-bg` | `--faifo-positive-border` |
| Warning | `--faifo-warning` | `--faifo-warning-bg` | `--faifo-warning-border` |
| Danger | `--faifo-danger` | `--faifo-danger-bg` | `--faifo-danger-border` |
| Info | `--faifo-info` | `--faifo-info-bg` | `--faifo-info-border` |

## Light and dark

The stylesheet follows the system preference. To pin a theme, set `data-theme="light"` or
`data-theme="dark"` on the root element or on any `data-faifo-design` scope:

```html
<html data-theme="dark">
```

A page that offers a toggle should apply the saved choice in a small classic script before the
stylesheet, so the first paint is already in the chosen theme.

## Terminal colours

{{readme:Terminal colours}}

## Colour tokens

{{tokens:Colour}}
