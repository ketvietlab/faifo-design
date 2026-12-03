# Bundled fonts

Porto Faifo Sans and Porto Faifo Mono are distributed under SIL OFL 1.1
([license](PortoFaifo-OFL.txt)). The collection's specimens and downloads are at
[portofaifo.com](https://portofaifo.com/). The unmodified WOFF2 files are from
[Porto Faifo v1.1.1](https://github.com/ketvietlab/porto-faifo/releases/tag/v1.1.1)
at [commit cf0e21a](https://github.com/ketvietlab/porto-faifo/commit/cf0e21a2f93fc87f24c934d31729a545069f4387).

- `PFSans-1.1.1/Variable/PortoFaifoSans[opsz,wght].woff2`, kept here as
  `PortoFaifoSans-Variable.woff2`, supplies the sans and display roles with weights 300–900 and
  optical sizes 8–72. The name has no brackets or comma because a site that serves the file
  under its own name would otherwise depend on how its host treats those characters in an
  address: some answer the address a browser asks for with a redirect to the encoded one.
- `PFMono-1.1.1/WOFF2/PortoFaifoMono-{Regular,Medium}.woff2` supplies the mono role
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

## Fallback faces

A face that loads with `swap` is drawn by the next family of the stack until it
arrives. `tokens.css` therefore declares `Porto Faifo Sans Fallback` and
`Porto Faifo Mono Fallback` directly after the brand families: platform fonts,
referenced with `local()` and never downloaded, with `size-adjust`,
`ascent-override` and `descent-override` fitted to the brand face. Lines keep
their breaks and their baseline when the brand face replaces them.

- Sans, weights 300–500: Arial, Liberation Sans or Arimo at 103.24%.
- Sans, weights 600–900: their bold faces at 101.16%.
- Mono: Menlo at 95.70%, which is exact because both are monospaced.

The sans adjustment is the mean over three samples (English letter frequencies,
Vietnamese prose, interface labels with capitals and digits); measured in
Chromium, a line of any of them differs from the brand face by under 3% at
every weight, and by 1.6% or less at the regular weight. `unicode-range` repeats the
coverage of the brand face, so a character it lacks still reaches Inter.

The numbers are generated. After replacing a font file, run
`python3 tools/design/font-fallback-metrics.py --write` (needs `fonttools` and
`brotli`, and the reference fonts that ship with macOS), then `npm run format`.
A test checks the overrides against the vertical metrics in the WOFF2 files.

Not covered: Android and Windows have no Menlo, and Android has no Arial, so
there the stack continues to Inter and the platform monospace as it did before.
