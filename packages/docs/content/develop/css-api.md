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
The stylesheet preserves every static class shipped in 0.4.0. This includes
named base classes, `sm:` through `xl:` layout variants such as `md:grid`,
`md:relative` and `lg:overflow-hidden`, and the `hover:`, `focus-visible:` and
`disabled:` color variants such as `hover:bg-accent`. Named colors follow the
active theme through their tokens.

New classes ship in documented static groups or are generated on demand. New
named layout base classes such as `col-span-2` are prebuilt. Generate additional
variants such as `md:col-span-2` and all `2xl:` variants through the extractor or
runtime. Arbitrary values, custom property syntax, important modifiers and
stacked variants also require generated rules. Normal utility declarations take
precedence over component styles, and declarations in `faifo.user` can override
them.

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
`w-screen` and `h-screen` use the viewport width and height. Numeric flex values,
grid counts and spans accept names such as `flex-1`, `grid-cols-3` and
`col-span-2`. Use a bracket value such as `w-[50%]` for a fractional width.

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
from `sm` to `2xl`. State variants follow the same breakpoint order, starting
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
engine. Selected base classes for named values ship in `api.css`. The engine also
handles arbitrary values, aspect ratios such as `aspect-4/3`, and integer
patterns. The static sheet includes grid track and span counts 1–12,
`flex-1`, `grow-0`, `shrink-0`, and divider widths 0, 1, 2, 4, and 8.
The engine generates other integer values on demand.

| Layout group | Examples |
| --- | --- |
| Grid tracks and placement | `grid-cols-3`, `grid-cols-subgrid`, `col-span-2`, `row-span-full`, `col-start-2` |
| Logical spacing and insets | `ms-4`, `pe-2`, `start-0`, `inset-e-auto` |
| Spacing and dividers between children | `space-x-4`, `space-x-reverse`, `divide-y-2`, `divide-line`, `divide-dashed` |
| Dimensions and aspect ratio | `size-8`, `h-dvh`, `min-w-xs`, `max-w-prose`, `max-w-screen-lg`, `aspect-video` |
| Flow and alignment | `float-start`, `columns-3`, `break-inside-avoid`, `object-cover`, `overscroll-y-contain`, `place-content-between` |
| Display and accessibility | `inline-table`, `list-item`, `invisible`, `isolate`, `sr-only`, `focus:not-sr-only` |

`container` caps its width at the active Faifo breakpoint. Apply `mx-auto`
to center it and `px-4` for horizontal padding. The spacing and divider
utilities apply between direct children and skip children with the `hidden`
attribute.

| Utility group | Examples |
| --- | --- |
| Transition and animation | `transition-colors`, `duration-200`, `delay-150`, `ease-in-out`, `animate-spin`, `animate-[fade_1s]` |
| Transforms | `hover:scale-105`, `scale-y-75`, `rotate-12`, `-translate-x-4`, `skew-y-6`, `origin-top-right`, `perspective-near`, `transform-gpu`, `backface-hidden`, `transform-3d` |
| Input and text selection | `cursor-pointer`, `pointer-events-none`, `select-none`, `resize-y`, `appearance-none`, `accent-accent`, `caret-accent`, `field-sizing-content` |
| Scroll and touch | `scroll-smooth`, `scroll-mt-4`, `scroll-px-4`, `snap-x`, `snap-mandatory`, `snap-start`, `touch-pan-x`, `touch-pinch-zoom` |
| Display preferences | `scheme-light-dark`, `forced-color-adjust-none` |
| Tables | `border-collapse`, `border-separate`, `border-spacing-x-2`, `table-fixed`, `caption-bottom` |
| SVG paint | `fill-none`, `fill-accent`, `stroke-current`, `stroke-2` |
| Generated content and rendering | `content-none`, `content-['Ready']`, `contain-paint`, `will-change-transform` |

The motion rules use Faifo's semantic duration and easing tokens and activate
under `prefers-reduced-motion: no-preference`. `transition-none` and
`animate-none` also work when the user requests reduced motion. The individual
CSS properties for scale, rotate and translate compose with the skew and GPU
utilities on the same element.

The static sheet includes the named animation, transition and easing presets,
common durations from 75 to 1000 ms, and `hover:scale-105`. Use the engine for
delays, arbitrary values, scroll spacing, table border spacing, translations,
semantic SVG, accent and caret colours, and unbundled transforms and variants.

For an arbitrary form, replace
the word inside brackets with a CSS value. When a prefix is shared, use an
explicit hint if needed, for example `text-[length:13px]`. A negative form is
available for the indicated scales and arbitrary values.

{{css-api-reference}}
