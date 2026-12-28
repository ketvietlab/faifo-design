# Products with their own UI kit

Some products ship their own components for a dense or specialised surface. Such a kit
shares the foundations of Faifo Design: tokens, fonts and icons. It does not reuse or
restyle Faifo Design components, and the component and composition rules of this skill do
not apply to the kit's own components. The kit documents and checks those itself.

## Tokens

- Load `faifo-design/tokens.css`. It needs its sibling `fonts/` directory to be served.
  It carries no component styles and no reset.
- Set `data-faifo-design` on the kit's root. For a fixed scheme, also set
  `data-theme="light"` or `data-theme="dark"`; without it the colours follow the system.
- Use `--faifo-*` tokens for colour, type, spacing, radius, border, shadow, focus, layer
  and motion. A kit may alias them under its own prefix. It does not add a second palette,
  type scale or dark scheme, and it does not build on `--faifo-ref-*` values, which are not
  semantic.
- Do not redefine a `--faifo-*` token. A redefinition also changes every Faifo Design
  component in that subtree.
- The kit owns its density. Where its dimensions differ, name them under its own prefix.
  Keep `--faifo-touch-target` as the hit area on touch screens and
  `--faifo-input-font-size` for editable text, which is 16px below 768px.
- When a token is missing, use the nearest existing one and propose the new token to the
  design system.

## Fonts

Use `--faifo-font-sans` and `--faifo-font-mono`. Do not ship another copy of the typefaces
or a font stack of your own.

## Icons

Import each icon from `faifo-design/icons`. `tokens.css` does not size the `Icon` component,
so a kit that loads only the tokens draws the data itself: pick the paths for 16, 20 or
24 pixels, use a matching `viewBox`, set the width and height on its own markup, fill with
`currentColor`, and either label the image or hide it from assistive technology. An app that
also loads `faifo-design/styles.css` may instead pass the icon to the `Icon` component of its
ketjs-view or React entry, inside a `data-faifo-design` root. Do not mix in another icon set;
propose a missing icon to the design system.

## No overrides

- The kit styles only the markup it renders, under its own root attribute and class or
  attribute prefix. It adds no global element selectors.
- Do not select the `fd-` classes, `data-ui` hooks or private descendants of Faifo Design components, and
  do not reuse those hook values or classes on the kit's markup.
- A page may show both. Each component keeps one owner: change a Faifo Design component
  through its public options, or in the design system itself.

The kit still owes its users visible keyboard focus, readable contrast in both schemes,
usable touch targets and respect for reduced motion.
