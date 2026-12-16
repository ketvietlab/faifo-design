---
title: "Icons"
description: "Porto Faifo Symbols: one family, three optical sizes."
group: "Foundations"
order: 6
---

`Icon` draws from **[Porto Faifo Symbols](https://portofaifo.com/symbols/)**, bundled with the
package. Each symbol has its own drawing at 16, 20 and 24 pixels, so a small icon is not a large
one scaled down, and every drawing sits on the pixel grid.

The set is one of the three parts of [Porto Faifo](https://portofaifo.com/), an open collection
of typefaces and interface symbols under the SIL Open Font License 1.1. Its symbols are drawn to
match the strokes of [Porto Faifo Sans](/design/typography/), which is why an icon and the label
beside it read as one thing. As of version 1.1.0 the collection has 322 symbols in four weights
(Light, Regular, Medium and Bold), each with its own drawing at 14, 16, 20 and 24 pixels. Faifo
Design bundles the Regular weight at 16, 20 and 24. The collection's site lets you search every
symbol by name, alias or category, and the source is on
[GitHub](https://github.com/ketvietlab/porto-faifo).

Every symbol is its own export of `faifo-design/icons`. Import the ones you draw and pass them to
`Icon`, or to a component's `icon` prop; a bundler then keeps only those symbols.

```tsx
import { Icon } from 'faifo-design'
import { iconPackage } from 'faifo-design/icons'

export const Mark = () => <Icon icon={iconPackage} size="small" tone="muted" />
```

## Names

Earlier versions gave icons by name: `<Icon name="package">` or `<Button icon="plus">`. A name is
looked up in a table that holds every symbol at every size, about 170 kB of source, and no
bundler can tell which entries a name will reach, so the whole table went into every bundle that
drew one icon.

Names still work once they are registered, and nothing registers them by default:

- `import 'faifo-design/icons/legacy'` once, in the application entry, registers every name. It
  puts every symbol in that bundle, as before.
- `registerIcons({ plus: iconPlus, x: iconX })` registers only the names you list, so code that
  still passes names keeps working at the size of the symbols it uses.

A name that nothing registered fails when it renders, and the error names the export to import
instead. To move to the new form, replace each name with its export: `name="arrow-down"` becomes
`icon={iconArrowDown}`, and `icon="plus"` on a component becomes `icon={iconPlus}`. The export
is `icon` followed by the name in PascalCase, as listed under each symbol below.

## Rules

- One family, one size per context. `small` (16px) inside dense rows and compact controls,
  `default` (20px) beside interface text, `large` (24px) for a standalone mark.
- An icon inherits the colour of its text. A `tone` is for meaning, not decoration.
- An icon beside a label is decoration and is hidden from assistive technology. An icon that
  stands alone needs a `label`, or better, an `IconButton` that owns the name and the hit area.
- Icons describe the interface. A person is an `Avatar`; an object's picture is a `Thumbnail`.

## All symbols

Under each symbol is its name and, below it, the export to import from `faifo-design/icons`.

A few names have no drawing of their own yet and borrow the nearest symbol by meaning: `radio`
draws `radio-tower`, `user-round` draws `user` and `sun-moon` draws `contrast`. Their names stay,
so a later drawing replaces them without a change on your side.

{{icons}}
