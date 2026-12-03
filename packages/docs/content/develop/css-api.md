---
title: "CSS API"
description: "Compose application layouts with Faifo utility classes and look up their syntax, tokens and variants."
group: "Guides"
order: 5
---

The CSS API gives you token-backed utility classes for markup you own in ketjs-view,
Vanilla or React applications. Use them on your own layout elements alongside Faifo
components. Faifo Design components use their own styles, and the Faifo and Két teams
keep component changes in the design system and use public component options when composing screens.
Keep utility classes off Faifo component markup and private descendants.

## Load the utility stylesheet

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

The prebuilt stylesheet includes named scale and keyword base classes and the single variants listed above.
Arbitrary values, custom property syntax, important modifiers and stacked variants
are part of the grammar below and require generated rules. Normal utility declarations
take precedence over component styles, and declarations in `faifo.user` can override them.

## Class syntax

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

The responsive variants reuse [Faifo layout thresholds](#responsive-variants).

## Generate utilities on demand

Load `faifo-design/styles.css` and `faifo-design/api.css` for the base layer and
prebuilt utilities. Add the CSS API runtime when markup needs arbitrary values
such as `p-[13px]` or variant combinations outside the prebuilt set.

### Browser runtime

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

## Using while developing

Keep the extractor running beside your dev server. Watch mode builds immediately
and regenerates the stylesheet when a matching file changes, appears, or is
removed. Quote globs so the CLI can find new files as you work. The CLI writes
the stylesheet only when its contents change.

For ketjs-view, put the generated file in your site's public directory and link
to it from the document head, for example with
`<link rel="stylesheet" href="/faifo-utilities.css">`. Run the following npm
scripts in separate terminals with `npm run css:watch` and `npm run dev`.

```json
{
  "scripts": {
    "dev": "ket-view dev",
    "css:watch": "faifo-design-api --watch -o public/faifo-utilities.css \"pages/**/*.{html,tsx}\""
  }
}
```

For a Vite or Next.js project, combine the dev server and the watcher with a
project-local dev dependency such as `concurrently`. In this Vite example,
import `./faifo-utilities.css` from your entry module after the Faifo stylesheet.

```json
{
  "scripts": {
    "dev": "concurrently --kill-others npm:css:watch npm:dev:server",
    "dev:server": "vite",
    "css:watch": "faifo-design-api -w -o src/faifo-utilities.css \"src/**/*.{html,js,jsx,ts,tsx}\""
  }
}
```

For Next.js, set `dev:server` to `next dev`, point the glob and output at your
source tree, and import the generated stylesheet from the root layout (App
Router) or custom App (Pages Router). Run the extraction command once without
`--watch` before starting either dev server so it can resolve the initial CSS
import. Run the same one-shot command before production builds, or add
`--check` to verify that an existing stylesheet is current in CI.

If your classes are assembled at runtime, use `faifo-design/api/runtime`
to generate CSS for the classes present in the browser.

## Cascade order

For normal declarations, precedence increases from left to right.

```css
@layer faifo.reset, faifo.theme, faifo.app, faifo.api, faifo.user;
```

Within `faifo.api`, a matching state variant outranks a plain responsive variant,
which outranks a base utility. Plain responsive variants increase in precedence
from `sm` to `xl`. State variants follow the same breakpoint order, starting
with states that have no breakpoint. The order of classes in the markup does
not change this priority.

The layer order reverses for important declarations. Faifo places important
utilities in separate sublayers so they still follow base, responsive, then
state precedence within the utility API. Put `!` after the variant prefixes,
as in `md:hover:!p-6`.

## Build a card

Each card uses `gap-2` and `bg-surface` from the prebuilt scale and
`p-[13px]` from the runtime. Open a preview on its own to use the full window
width. At 48rem, `md:p-6` takes precedence over the arbitrary padding.
Select **Review steps** to open the native disclosure.

### ketjs-view

{{css-api-preview:ketjs-view}}

### Vanilla

{{css-api-preview:vanilla}}

### React example

{{css-api-preview:react}}

## Borders, backgrounds and effects

| Group | Examples |
| --- | --- |
| Side and axis borders | `border-b border-b-line`, `border-x-2`, `border-s-dashed` |
| Edge and corner radii | `rounded-t-lg`, `rounded-ss-sm`, `rounded-br-[13px]`, `rounded-none` |
| Outlines | `outline-2 outline-dashed outline-focus outline-offset-2`, `outline-hidden` |
| Rings and shadows | `ring-2 ring-accent ring-offset-2 ring-offset-surface shadow-md`, `inset-ring-1`, `inset-shadow-sm`, `drop-shadow-sm` |
| Backgrounds and blends | `bg-cover bg-top-right bg-no-repeat`, `bg-clip-padding`, `bg-origin-content`, `bg-blend-multiply`, `mix-blend-screen` |
| Gradients | `bg-linear-to-r from-accent-soft via-surface via-40% to-surface-subtle`, `bg-linear-45`, `bg-radial`, `bg-conic` |
| Filters | `blur-sm brightness-75`, `backdrop-blur-md backdrop-saturate-150`, `filter-none` |

Borders on a side or axis default to a solid style. Use `border-b-dashed` to change
just that side. A ring defaults to the Faifo focus-ring color. Combine ring, inset
ring and shadow sizes on the same element. A shadow color utility re-colors a
named shadow size, for example `shadow-md shadow-accent`. When writing an
arbitrary shadow or drop shadow, include its color in the arbitrary value. Use
`outline-hidden` to hide an outline while keeping it available in forced colors.

Use named colors for gradient stops. Add a position utility such as `from-10%`
to move a stop, or `via-none` to clear the middle stop. Filter and backdrop filter
functions compose on the same element. Use `filter-none` or `backdrop-filter-none`
to clear their respective filter.

Named scales, colors and keywords ship in `api.css`. Open-ended numbers such
as `brightness-75`, gradient angles and stop positions, arbitrary values and
custom property forms are generated by the runtime or extractor.

## Typography utilities

| Group | Classes and syntax |
| --- | --- |
| Font family and style | `font-sans`, `font-serif`, `font-mono`, `italic`, `not-italic`, `font-stretch-condensed`, `font-stretch-75%`, `antialiased`, `subpixel-antialiased` |
| Numeric features | `normal-nums`, `ordinal`, `slashed-zero`, `lining-nums`, `oldstyle-nums`, `proportional-nums`, `tabular-nums`, `diagonal-fractions`, `stacked-fractions` |
| Spacing and alignment | `tracking-tighter` through `tracking-widest`, `indent-4`, `-indent-px`, `align-middle`, `align-[0.2em]` |
| Case and overflow | `uppercase`, `lowercase`, `capitalize`, `normal-case`, `truncate`, `text-ellipsis`, `text-clip`, `line-clamp-2`, `line-clamp-none` |
| Wrapping and hyphenation | `text-wrap`, `text-nowrap`, `text-balance`, `text-pretty`, `whitespace-pre-wrap`, `break-all`, `wrap-break-word`, `wrap-anywhere`, `hyphens-auto` |
| Decoration | `underline`, `overline`, `line-through`, `no-underline`, `decoration-accent`, `decoration-dotted`, `decoration-2`, `decoration-auto`, `decoration-from-font`, `underline-offset-4` |
| Lists | `list-none`, `list-disc`, `list-decimal`, `list-inside`, `list-outside`, `list-image-none`, `list-image-[url(marker.svg)]` |
| Text shadows | `text-shadow-2xs` through `text-shadow-lg`, `text-shadow-none`, `text-shadow-accent`, `text-shadow-[0_1px_2px_currentColor]` |

Named font-stretch classes use percentage values, such as 75% for
`font-stretch-condensed`. The prebuilt stylesheet includes the named typography
scales and keywords, including `line-clamp-1` through `line-clamp-6` and `line-clamp-none`. Generate
rules for higher clamp counts, numeric font stretch percentages, indent or
decoration values outside the prebuilt scales, arbitrary values, and custom
properties. For ambiguous custom properties, use a type hint such as
`decoration-(length:--rule-width)` or `font-(family-name:--display-family)`.

## Class reference

The tables use the same utility definitions and token scales as the CSS API
engine. For an arbitrary form, replace
the word inside brackets with a CSS value. When a prefix is shared, use an
explicit hint if needed, for example `text-[length:13px]`. A negative form is
available for the indicated scales and arbitrary values.

{{css-api-reference}}
