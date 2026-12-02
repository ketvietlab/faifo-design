# Bundled fonts

Porto Faifo Sans and Porto Faifo Mono are distributed under SIL OFL 1.1
([license](PortoFaifo-OFL.txt)). The unmodified WOFF2 files are from
[Porto Faifo at fff107b](https://github.com/ketvietlab/porto-faifo/tree/fff107bff9b9e024c3f22eed01a6d89ef240c5af).

- `fonts/variable/PortoFaifoSans[opsz,wght].woff2` supplies the sans and display
  roles with weights 300–900 and optical sizes 8–72.
- `fonts/mono/woff2/PortoFaifoMono-{Regular,Medium}.woff2` supplies the mono role
  at weights 400 and 500. CSS font matching and synthesis also support other roles.

Both families cover Vietnamese and the đồng symbol (₫). This revision has upright
faces only, so browsers can synthesize italics for Porto Faifo glyphs. Inter 4.1
([upstream release](https://github.com/rsms/inter/releases/tag/v4.1),
[license](LICENSE.txt)) supplies the sans fallback, with regular and italic
variable faces. The mono stack falls through to platform monospace families.

The CSS build embeds WOFF2 files in `styles.css` so KetJS can serve a single
content-addressed stylesheet. Font loading uses `font-display: swap`. Allow
`data:` in `font-src` when using the bundled stylesheet. Consumers using the
standalone `tokens.css` must serve its sibling `fonts/` directory.
