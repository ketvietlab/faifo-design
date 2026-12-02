---
title: "Token reference"
description: "Every custom property the stylesheet declares, with its value."
group: "Reference"
order: 9
---

Tokens are declared once, in `foundations/tokens.css`, in three tiers: **reference** tokens
(`--faifo-ref-*`, the palette, read only by that file), **semantic** tokens that say what a
value is for, and **component** tokens for values one component needs. Component CSS and
application CSS use semantic and component tokens only.

`faifo-design/tokens.css` exports the tokens alone, for a component kit that shares the
foundations without the components.

The swatch beside a colour token is drawn with the token itself, so it follows the theme of this
page.

## All tokens

{{tokens}}
