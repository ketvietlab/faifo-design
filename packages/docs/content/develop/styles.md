---
title: "Styles and theming"
description: "How to load the stylesheet, write your own CSS beside it, and override the design system: which tokens, where, and what stays out of reach."
group: "Guides"
order: 4
---

`faifo-design/styles.css` is one file: reset, tokens, fonts and the rules of every component.
This page is the working guide to it: how to load it, how to write application CSS next to
it, and how to change what it gives you.

## Load it once

```css
/* app.css, the stylesheet your application already bundles */
@import "faifo-design/styles.css";
```

A page without a bundler links the built file instead:

```html
<link rel="stylesheet" href="/vendor/faifo-design/styles.css" />
```

Components are styled only inside an element that carries `data-faifo-design`. Tokens are
declared on `:root`, so they are available everywhere, also outside that element.

```html
<body>
  <main data-faifo-design>…</main>
</body>
```

## The five layers

The stylesheet is written in cascade layers, declared in this order on its first line:

```css
@layer faifo.reset, faifo.theme, faifo.app, faifo.api, faifo.user;
```

| Layer | Holds | You write in it |
| --- | --- | --- |
| `faifo.reset` | The reset | No |
| `faifo.theme` | Tokens: every `--faifo-*` custom property | No |
| `faifo.app` | Component rules | No |
| `faifo.api` | CSS API utilities | No |
| `faifo.user` | Nothing from the design system | Yes |

The `@ketvietlab/ketjs` host declares its own `ket.*` layers and determines their
order relative to the `faifo.*` layers.

For normal declarations, a later layer wins regardless of selector specificity. Unlayered
rules win over all layers. Use `faifo.user` or a layer you declare after `faifo.api`
for application overrides. For important declarations, the layer order reverses.

```css
@import "faifo-design/styles.css";

@layer faifo.user {
  :root {
    --faifo-accent: #0f766e;
  }
}
```

An application with layers of its own fixes where they stand by naming every layer in one
statement **before** the import. The first statement that names a layer decides its place:

```css
@layer faifo.reset, faifo.theme, faifo.app, faifo.api, app.screens, faifo.user;
@import "faifo-design/styles.css";

@layer app.screens {
  .order-summary { … }
}
```

Two things to avoid. `!important` reverses the order of layers, so an important declaration in
`faifo.user` *loses* to an important one in an earlier layer. `revert-layer` hands a property
back to the design system from inside your rule and is reported by the
[layout audit](/develop/contract/#layout-audit).

## Writing your own CSS

Your screens have elements of their own: a summary beside a form, a map, a print header. Style
them with your own class names and the system's tokens, so they follow the theme, the density
and the dark scheme without a second set of values:

```css
@layer faifo.user {
  .order-summary {
    display: grid;
    gap: var(--faifo-space-3);
    padding: var(--faifo-surface-inset);
    border: 1px solid var(--faifo-panel-border);
    border-radius: var(--faifo-radius-lg);
    background: var(--faifo-panel-bg);
    color: var(--faifo-text-main);
    font-size: var(--faifo-text-sm);
    line-height: var(--faifo-line-sm);
  }

  .order-summary-note {
    color: var(--faifo-text-secondary);
  }

  .order-summary[data-pinned] {
    position: sticky;
    inset-block-start: 0;
    z-index: var(--faifo-layer-sticky);
    box-shadow: var(--faifo-shadow-md);
  }
}
```

| For | Use | Not |
| --- | --- | --- |
| Colour | Semantic tokens: `--faifo-text-*`, `--faifo-panel-*`, `--faifo-accent-*`, `--faifo-danger-*` | A hex value, or `--faifo-ref-*` |
| Space | `--faifo-space-*` | A length of your own |
| Type | `--faifo-text-*` with the matching `--faifo-line-*`, `--faifo-weight-*` | A `font-size` in pixels |
| Corners | `--faifo-radius-*`, `--faifo-control-radius` | A radius of your own |
| Depth | `--faifo-shadow-*` | A `box-shadow` you drew |
| Stacking | `--faifo-layer-*` | A numeric `z-index` |
| Motion | `--faifo-duration-*`, `--faifo-ease-*` | A duration of your own |

Before writing layout CSS, look for the component that already does it: `Stack`, `Inline`,
`Grid`, `Surface` and the page patterns own spacing and alignment, and they adapt to phones.
The [token reference](/design/tokens/) lists every name with its value in both schemes.

## Overriding: start with the least

Reach for the first of these that does the job.

| You want | Do this |
| --- | --- |
| A different look that the component offers | A prop: `variant`, `size`, `tone` |
| Another brand colour, radius or font everywhere | Redefine tokens on `:root` |
| A different density or scheme in one area | `data-density` or `data-theme` on that area |
| One measure of one component | Redefine that component's token on a scope |
| A look no prop or token gives | Change the component in the design system |

### Tokens for the whole application

Redefine tokens on `:root`, the element the design system declares them on:

```css
@layer faifo.user {
  :root {
    /* Brand colour: the fill of primary actions and its states. */
    --faifo-accent: #0f766e;
    --faifo-accent-hover: #0d5f59;
    --faifo-accent-active: #0a4d48;
    /* The tints and the text colour differ between the schemes. */
    --faifo-accent-subtle: light-dark(#e6f4f2, #12312e);
    --faifo-accent-muted: light-dark(#cfe9e5, #17403c);
    --faifo-accent-border: light-dark(#a7d6cf, #1f5a54);
    --faifo-accent-text: light-dark(#0b5a54, #5fd0c4);
    --faifo-focus-ring: 0 0 0 3px light-dark(#cfe9e5, rgb(95 208 196 / 24%));

    --faifo-control-radius: 0.375rem;
  }
}
```

`--faifo-accent` carries white text (`--faifo-on-accent`); keep at least 4.5:1 between the two.
`light-dark()` picks the first value in the light scheme and the second in the dark one, which
is how the system's own tokens are written.

Why `:root` and not `[data-faifo-design]`: many tokens are defined from other tokens, and such
a definition is resolved on the element that declares it. `--faifo-action-primary-bg` is
`var(--faifo-accent)`, declared on `:root`. Redefine `--faifo-accent` on `:root` and the
primary button follows. Redefine it on an element further in, and that element's children
inherit the new `--faifo-accent` but the *old*, already resolved `--faifo-action-primary-bg`:
links and tints change, the primary button does not.

### Tokens for one area

A scope takes the tokens it needs, including the ones derived from them:

```css
@layer faifo.user {
  .partner-portal {
    --faifo-accent: #7c3aed;
    --faifo-accent-hover: #6d28d9;
    --faifo-accent-active: #5b21b6;
    --faifo-action-primary-bg: var(--faifo-accent);
    --faifo-action-primary-hover: var(--faifo-accent-hover);
    --faifo-action-primary-active: var(--faifo-accent-active);
  }
}
```

Density and the colour scheme need no CSS at all:

```html
<section data-faifo-design data-density="compact">…</section>
<aside data-faifo-design data-theme="dark">…</aside>
```

| Attribute | On | Effect |
| --- | --- | --- |
| `data-faifo-design` | The application root, or any area | Components inside are styled |
| `data-theme="light"` or `"dark"` | The root element or a `data-faifo-design` element | Pins the colour scheme; without it the system preference decides |
| `data-density="compact"` or `"comfortable"` | A `data-faifo-design` element | Shifts control height, row height and gaps |

### Tokens of one component

Some measures belong to one component and have a token of their own: the sidebar width, the
height of a row, the height of a table header. Set them on your own element around the
component, or on the component's hook. A rule that only sets custom properties on a hook is
not a restyle, and the [ratchet](/develop/contract/#hook-ownership-ratchet) does not count it.

```css
@layer faifo.user {
  /* Your wrapper: a wider sidebar, and taller rows in every table and tree inside. */
  .warehouse {
    --faifo-sidebar-width: 17rem;
    --faifo-row-height: 3rem;
  }

  /* The hook itself, with nothing but a token. */
  [data-ui="table"] {
    --faifo-table-header-height: 3rem;
  }
}
```

Prefer the wrapper. A component may set one of its tokens itself to express a state (a
collapsed sidebar sets `--faifo-sidebar-width` to zero on the shell), and a rule of yours on
the same element would win over that state. A value inherited from a wrapper does not.

`--faifo-row-height` and `--faifo-control-height` are set on the `data-faifo-design` element
from the density, so a wrapper that redefines them has to be that element or one inside it.

### Your elements beside a component

A rule may mention a component as long as what it styles is yours:

```css
@layer faifo.user {
  /* Yours inside a component. */
  [data-ui="surface"] .order-summary-note {
    margin-block-start: var(--faifo-space-2);
  }

  /* Yours around a component. */
  .order-row:has([data-ui="badge"][data-tone="danger"]) {
    background: var(--faifo-danger-bg);
  }
}
```

## What not to override

A rule whose subject is a design-system element, and that declares anything but a token on it,
is a second definition of that component:

```css
/* Do not: the look of a badge is decided in the design system. */
[data-ui="badge"] {
  border-radius: 0;
  text-transform: uppercase;
}
```

It works today, because your layer wins. It breaks later: the component's markup and rules
change between versions, and only its props, its tokens and its `data-ui` names are public.
When a component looks wrong on your screen, it is missing a variant or has a defect: change
it in the design system, with a specimen and a test, and every screen gets the fix. The
[contract](/develop/contract/) describes the ratchet that keeps such rules from growing, and
the audit you can run over your own stylesheets:

```bash
npx faifo-design-layout-audit src/screens/orders.css
```

Also leave the `--faifo-ref-*` palette alone. It is read only by the token file, and the
semantic tokens are what components and your CSS depend on.

## Fonts

Replace the typeface by redefining the family tokens on `:root`. `--faifo-font-display` is
defined from `--faifo-font-sans`, so headings follow.

```css
@layer faifo.user {
  :root {
    --faifo-font-sans: "Your Sans", ui-sans-serif, system-ui, sans-serif;
    --faifo-font-mono: "Your Mono", ui-monospace, monospace;
  }
}
```

Porto Faifo Sans, Porto Faifo Mono and Inter are embedded in the stylesheet as WOFF2 under SIL
OFL 1.1. Nothing is fetched from a font service. A content security policy must allow `data:` in
`font-src`. When you bundle the package source yourself, as this site does, your bundler can
emit the fonts as files instead.

Fonts served as files arrive after the first paint. The token layer covers that period itself:
each brand family is followed by a platform font with the same average advance, ascent and
descent, so text does not re-break or shift when the brand font replaces it. There is nothing to
configure, and no preload is required for a stable layout. Long-lived caching of the font files
is still worth setting on your host, because it removes the change of letter shapes as well.

## Tokens without components

`faifo-design/tokens.css` exports the token layer alone, for a kit that shares the foundations
and renders its own components:

```css
@import "faifo-design/tokens.css";

.kit-card {
  padding: var(--faifo-space-4);
  border-radius: var(--faifo-radius-lg);
  background: var(--faifo-panel-bg);
}
```

## Check your work

- Switch the scheme and the density on the screen you changed; a value that does not follow is
  a literal that should have been a token.
- Run `npx faifo-design-layout-audit` over the stylesheets you touched.
- Search your CSS for `!important`, hex colours and numeric `z-index`: each is a sign that a
  token or a component was skipped.

## Prebuilt CSS API

Load the optional utility stylesheet alongside the main stylesheet:

```css
@import "faifo-design/styles.css";
@import "faifo-design/api.css";
```

Use utilities on application markup, for example `class="grid gap-4 md:gap-6 bg-surface"`.
The stylesheet includes the named scale and keyword utilities, including supported
negative values. It includes `sm:`, `md:`, `lg:` and `xl:` for display, flex, grid,
position, overflow, spacing and sizing, and `hover:`, `focus-visible:` and
`disabled:` for color. Named colors follow the active theme through their tokens.

The prebuilt stylesheet includes base classes and the single variants listed above.
Arbitrary values, custom property syntax, important modifiers and stacked variants
are part of the grammar below and require generated rules. Normal utility declarations
take precedence over component styles, and declarations in `faifo.user` can override them.

## CSS API grammar

Faifo Design uses unprefixed utility classes. Named scale values such as `p-4`,
`text-sm` and `bg-surface` follow the active Faifo theme. Class names can also
use bracket values, such as `p-[13px]`, or custom properties, such as
`p-(--my-gap)`. An underscore represents a space. Escape a literal underscore
with a backslash. Underscores inside URLs and CSS variable names stay literal.
For a class that can set more than one property, use a type hint such as
`text-(length:--size)` or `border-(length:--width)` to select the property.

`border`, `rounded` and `shadow` use Faifo's default width, radius and shadow
tokens. Pair `border` with `border-solid` when the element has no border style.
`w-screen` and `h-screen` use the viewport width and height. Numeric flex
values, grid counts, spans and fractions use explicit bracket values in this
release, for example `flex-[1]`, `grid-cols-[repeat(3,minmax(0,1fr))]`,
`col-[span_2]` and `w-[50%]`.

Use `-m-4` for negative margin and `!p-4` for an important declaration. Stack
variants with colons, for example `md:hover:bg-accent`. State variants include
`hover`, `focus`, `focus-visible`, `active` and `disabled`. Boolean ARIA
variants such as `aria-expanded` match the attribute value `true`.
`group-hover` matches a descendant of a hovered element with class `group`.
`dark` follows Faifo's root and scoped theme settings and uses the system
preference where no explicit theme applies.

The responsive variants reuse Faifo layout thresholds. `sm` applies above
42rem, `md` from 48rem, `lg` from 64rem, and `xl` above 75rem.

## Generate utilities on demand

Load `faifo-design/styles.css` and `faifo-design/api.css` for the base layer and
prebuilt utilities. Add the CSS API runtime when markup needs arbitrary values
such as `p-[13px]` or variant combinations outside the prebuilt set.

Base, state and responsive utilities share the same cascade order across
`api.css`, server-extracted CSS and browser-generated CSS. At the `md`
breakpoint, `md:p-4` takes precedence over `p-[13px]`. A matching state
variant takes precedence over plain responsive utilities. For example,
`hover:p-[15px]` takes precedence over `md:p-4` while the element is hovered.
Among matching state variants, a larger breakpoint takes precedence over a
smaller one, so `md:hover:` takes precedence over plain `hover:` at `md`.

### Vanilla

The runtime observes one root at a time. Starting it again replaces the active
observer and removes its generated stylesheet. It scans the existing
markup and watches added elements and class changes. Pass an element or shadow
root as `root` to scope the scan, and pass `nonce` if your CSP requires one for
inline styles. Call `stop()` to remove the observer and its generated stylesheet.

```js
import { start, stop } from 'faifo-design/api/runtime'

start()
// At application teardown:
stop()
```

### ketjs-view and other server renderers

Generate CSS from the rendered HTML so the first response includes the utilities.
Add the result to a stylesheet served with the page, or to a style element in the
head with the response nonce when applicable. Start the browser runtime on pages
whose class lists can change after rendering.

```js
import { extractCss } from 'faifo-design/api/extract'

const css = extractCss(renderedHtml)
```

### React

Start the runtime in a client effect after React mounts the root element.

```jsx
import { useEffect, useRef } from 'react'
import { start, stop } from 'faifo-design/api/runtime'

export function App() {
  const root = useRef(null)

  useEffect(() => {
    start({ root: root.current })
    return stop
  }, [])

  return <main ref={root} className="p-[13px] md:p-4">Overview</main>
}
```

For server-rendered React, include the extracted CSS after the Faifo stylesheets
in the initial response. The client effect observes classes added after hydration.

```jsx
import { renderToString } from 'react-dom/server'
import { extractCss } from 'faifo-design/api/extract'
import { App } from './App.js'

const html = renderToString(<App />)
const css = extractCss(html)
// Send html in the document body and css in a stylesheet linked from the head.
```

During a build, the CLI accepts files and quoted globs across platforms. Source
extraction finds complete utility tokens in literals and does not evaluate
expressions. Extract from rendered HTML or use the browser runtime for classes
assembled dynamically.

```sh
npx faifo-design-api 'src/**/*.{html,tsx}' --output public/utilities.css
```
