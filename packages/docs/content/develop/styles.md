---
title: "Styles and theming"
description: "The stylesheet's layers, what an application may override, and what it may not."
group: "Guides"
order: 4
---

`faifo-design/styles.css` is one file: reset, tokens, fonts and the rules of every component. It
is written in cascade layers, so an application's own CSS has a predictable place.

## Layers

```css
@layer ket.reset, ket.theme, ket.app, ket.user;
```

| Layer | Holds |
| --- | --- |
| `ket.reset` | The reset |
| `ket.theme` | Tokens: every `--faifo-*` custom property |
| `ket.app` | Component rules |
| `ket.user` | Nothing from the design system: it is yours |

The layer names are the KetJS theme contract, which is why they keep the framework's spelling.
Rules you write in `ket.user`, or outside any layer, win over the design system without
specificity tricks.

## What to change: tokens

Theme an application by redefining semantic tokens, never by restyling a component:

```css
@layer ket.user {
  [data-faifo-design] {
    --faifo-accent: #0f766e;
    --faifo-accent-hover: #0d5f59;
    --faifo-accent-active: #0a4d48;
    --faifo-control-radius: 0.375rem;
  }
}
```

Use `light-dark()` when a value must differ between themes, as the system's own tokens do.
Leave the `--faifo-ref-*` palette alone: it is read only by the token file.

## What not to change: components

A rule whose subject is a design-system element is a second definition of that component:

```css
/* Do not: the look of a badge is decided in the design system. */
[data-ui="badge"] {
  border-radius: 0;
}
```

When a component looks wrong on your screen, the component is missing a variant or has a
defect. Change it there. The [contract](/develop/contract/) describes the ratchet that keeps
such rules from growing.

## Scope, theme and density

| Attribute | On | Effect |
| --- | --- | --- |
| `data-faifo-design` | The application root | Components inside are styled |
| `data-theme="light"` or `"dark"` | The root element or a scope | Pins the colour scheme |
| `data-density="compact"` or `"comfortable"` | A scope | Shifts the density tokens |

## Tokens without components

`faifo-design/tokens.css` exports the token layer alone, for a kit that shares the foundations
and renders its own components. See the [token reference](/design/tokens/).

## Fonts

Porto Faifo Sans, Porto Faifo Mono and Inter are embedded in the stylesheet as WOFF2 under SIL
OFL 1.1. Nothing is fetched from a font service. A content security policy must allow `data:` in
`font-src`. When you bundle the package source yourself, as this site does, your bundler can
emit the fonts as files instead.
