---
title: "The data-ui contract"
description: "Hooks an application may rely on, and the checks that keep ownership clear."
group: "Guides"
order: 6
---

Every element a component renders carries a `data-ui` value. That value is public: tests,
application behaviour and other tools may select it, and it does not change without a changelog
entry. What is not public is the look of that element.

The same element carries the class `fd-<hook>`, which is what the stylesheets select. Keep both in
markup you write with a hook: `data-ui` names the element for behaviour, the class styles it.
`hookClass('badge')` from `faifo-design/contract` returns `fd-badge`.

```ts
import { HOOKS, OWNERS } from 'faifo-design/contract'

HOOKS.includes('badge') // true: every hook, sorted
Object.keys(OWNERS) // the owning component groups, each with the hooks it renders
```

Each component page ends with the hooks its components render.

## Hook ownership ratchet

{{readme:Hook ownership ratchet}}

## Layout audit

`faifo-design-layout-audit` reads stylesheets and reports three kinds of violation of the
[layout rules](/design/layout/): `owned-hook` (restyling a design-system element, L8),
`hand-made-frame` (a second boundary around content, L2) and `revert-layer` (L8).

```bash
npx faifo-design-layout-audit --config design-system-layout.json
npx faifo-design-layout-audit src/screens/orders.css
npx faifo-design-layout-audit rendered/order.html
```

It exits with 0 when clean, 1 on a violation or a configuration problem and 2 on a usage error.
Adopt it area by area: list the stylesheets that already comply under `enforce` in the
configuration, and grow that list as areas migrate. The audit does not prove that the right
component was chosen, and it cannot see every indirect override.

In rendered `.html` pages and fragments it reports `money-locale`: a money field without a `locale`, which
the browser reads in its own number format. List them under `enforceHtml`, beside `enforce`:

```json
{ "enforce": ["src/orders/**/*.css"], "enforceHtml": ["rendered/**/*.html"] }
```

`auditLayoutCss` and `auditMoneyFields` from `faifo-design/contract` are the same checks as functions.
