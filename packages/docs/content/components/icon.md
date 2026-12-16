---
title: "Icon"
description: "Porto Faifo Symbols at three optical sizes."
category: General
order: 2
sources:
  - primitives/icon
specimens:
  - status/typography-icons
---
`Icon` draws one symbol from the bundled
[Porto Faifo Symbols](https://portofaifo.com/symbols/) set. Each symbol has a drawing for 16,
20 and 24 pixels, so a small icon is not a scaled-down large one. An icon takes the colour of the
text around it unless a `tone` says otherwise.

Pass the symbol's own export from `faifo-design/icons`: `<Icon icon={iconPlus} />`. A bundle then
holds only the symbols you import. The older `name="plus"` draws only once the name is registered,
with `import 'faifo-design/icons/legacy'` (every symbol, in every bundle) or `registerIcons`; see
[Icons](/design/icons/#names).

## When to use

- Pass a `label` only when the icon stands alone and carries meaning. Inside a button or beside a
  label it is decoration and stays hidden from assistive technology.
- Use `IconButton` for an action shown as a symbol; it owns the hit area, the name and the tooltip.
- Use `Thumbnail` or `Avatar` for a record's picture or a person. Icons are for interface meaning,
  not content.
