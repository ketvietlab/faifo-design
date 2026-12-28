---
title: "Contract"
description: "The `data-ui` hooks a consumer may rely on."
category: Other
order: 2
sources:
  - contract
specimens: []
readme:
  - Hook ownership ratchet
---
Every element a component renders carries a `data-ui` hook and the class `fd-<hook>` that styles it.
`HOOKS` lists the hooks and `OWNERS`
names the component each belongs to. A hook's look is decided in the design system, never a second
time in a host stylesheet.

## When to use

- Select a hook in tests and in application behaviour; do not restyle it.
- `faifo-design/contract` also exports the ratchet a consumer runs over its own stylesheets
  (`designSystemHookRestyles`, `hookRestyleRatchet`) so restyles of design-system elements can only
  become fewer.
