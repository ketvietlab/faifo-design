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
`disabled:` color variants such as `hover:bg-accent`. The same colors are also
prebuilt for `focus-within:`, `checked:` and `enabled:`. Named colors follow the
active theme through their tokens.

New classes ship in documented static groups or are generated on demand. New
named layout base classes such as `col-span-2` are prebuilt. Generate additional
variants such as `md:col-span-2` and all `2xl:` variants through the extractor or
runtime. Fractions, slash modifiers, container queries, arbitrary syntax, important
modifiers and stacked variants also require generated rules. Normal utility declarations take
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
`col-span-2`. Use a fraction such as `w-1/2` or `size-1/2` for half the available size.

Sizing, basis and inset utilities accept fractions such as `w-1/2`, `basis-2/3`
and `-inset-1/4`. Color utilities accept an opacity modifier after `/`
such as `bg-surface/50`, `text-primary/[0.3]`, `decoration-accent/50`,
`text-shadow-ink/50` or `border-x/(--o)`.
The color comes from the active theme and the custom opacity property uses a
percentage. Use CSS-wide keywords such as `inherit` without an opacity modifier.
Faifo treats `border-x/(--o)` as an opacity modifier on the default
inline border color. Use `border-x-primary/(--o)` to name a color explicitly. Use `text-sm/6` for a spacing-token line height or
`text-sm/[1.2]` for a unitless line height.

Set a CSS property with `[mask-type:luminance]` or `[--my-var:10px]`.
Arbitrary selector variants use `&` for the utility's element, as in
`[&>*]:p-2` or `[&:nth-child(3)]:p-2`. Use `_` for spaces and stack
variants left to right, for example `md:[&>*]:hover:p-2`. Arbitrary
conditional variants can wrap the rule, as in `[@media(min-width:900px)]:p-2`.

Use `-m-4` for negative margin and `p-4!` or `!p-4` for an important declaration.
Stack variants with colons, as in `md:hover:bg-accent`. The extractor and runtime
generate the variants below beyond the prebuilt set.

| Group | Variants |
| --- | --- |
| Interaction | `hover`, `focus`, `focus-visible`, `focus-within`, `active`, `enabled`, `disabled`, `visited`, `target`, `open`, `inert` |
| Position and structure | `first`, `last`, `only`, `odd`, `even`, `first-of-type`, `last-of-type`, `only-of-type`, `empty`, `nth-*`, `nth-last-*`, `nth-of-type-*`, `nth-last-of-type-*`, `*:` (children), `**:` (descendants) |
| Form state | `checked`, `indeterminate`, `default`, `required`, `optional`, `valid`, `invalid`, `user-valid`, `user-invalid`, `in-range`, `out-of-range`, `placeholder-shown`, `autofill`, `read-only`, `read-write` |
| Pseudo-elements | `before`, `after`, `placeholder`, `file`, `marker`, `selection`, `first-line`, `first-letter`, `backdrop` |
| Relationships | `group-*` (marked ancestor), `peer-*` (marked preceding sibling), `in-*` (any matching ancestor), `has-*`, `not-*` |
| Attributes | `aria-*`, `aria-[…]`, `data-*`, `data-[…]` |
| Media and feature queries | `motion-safe`, `motion-reduce`, `contrast-more`, `contrast-less`, `forced-colors`, `not-forced-colors`, `print`, `portrait`, `landscape`, `pointer-fine`, `pointer-coarse`, `pointer-none`, `any-pointer-fine`, `any-pointer-coarse`, `any-pointer-none`, `noscript`, `supports-[…]` |
| Initial style | `starting` |
| Direction and theme | `rtl`, `ltr`, `dark`, `light`, `not-dark`, `not-light` |

`hover` and compounds such as `group-hover` require a primary input that can
hover. Mark ancestors with `group` or `group/menu` and preceding siblings with
`peer` or `peer/choice`. For example, `group-focus-within/menu:p-4` targets a
descendant of `group/menu` while that group contains focus, and
`peer-checked/choice:block` follows a checked `peer/choice`.

Use `has-checked:` or `has-[:focus]:` to match an element with a matching
descendant. Use `not-hover:` to match when hover is unavailable or the element
is outside hover, and `not-[.selected]:` to exclude a selector.
`group-not-checked:` and `peer-not-checked:` compose with a selector state.
`group-not-hover:` and `peer-not-hover:` are unsupported because `not-hover:`
produces both a selector and a separate media-only rule. Theme scopes are also
standalone variants, so relationship variants such as `in-dark:` are unsupported.
Stack independent variants, as in `dark:group-hover/menu:p-4`.
`aria-expanded:` matches `aria-expanded="true"`, `aria-[sort=ascending]:` matches
an explicit value, `data-active:` checks presence, and `data-[state=open]:`
checks equality. For positions use `nth-3:` or `nth-[2n+1]:`. Use
`supports-[display:grid]:` for CSS feature tests.

`before:` and `after:` set empty content by default so the pseudo-element
renders. Set it with `before:content-['New']` or `before:content-(--label)`, and
suppress the pseudo-element with `before:content-none`. These utilities set
the local `--faifo-api-content` property, which other pseudo-element utilities
read even when they come later in the stylesheet. `marker:` and `selection:`
apply to the utility element and its descendants. `dark:` and `light:` follow
Faifo's root and scoped themes and use the system preference where no explicit
theme applies. `not-dark:` follows the same scope and preference as `light:`,
and `not-light:` follows `dark:`.

Viewport variants use the [Faifo layout thresholds](#responsive-variants).
`2xl:` starts at 96rem. Use `max-lg:` below 64rem and `md:max-lg:` for
the range from 48rem to below 64rem. The legacy `sm:` and `xl:` breakpoints
start above 42rem and 75rem. Their `max-*` counterparts include the threshold.
Use `min-[900px]:` and `max-[600px]:`
for one-off widths.

Give a parent `@container` and use `@md:flex` on a descendant. To query a
specific ancestor, give it `@container/card` and use `@sm/card:p-2` on a
descendant. `@sm`, `@md`, `@lg`, `@xl` and `@2xl` start at 24rem,
28rem, 32rem, 36rem and 42rem respectively. Use `@sm:@max-lg:` for a
bounded range, and `@min-[475px]:` or `@max-[960px]/card:` for custom widths.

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
in this order: viewport upper bounds, named viewport minimums from `sm`
through `2xl`, arbitrary viewport minimums, container upper bounds, container
minimums, and other conditions such as media, supports, arbitrary at-rules,
and `starting`. Pseudo-classes and pseudo-elements, compounds, attributes, child
selectors, direction and theme scopes all count as states. The hover capability
query is part of the state. Within a layer and unit,
minimums increase and upper bounds decrease in width. A range takes the
highest layer of its bounds. State variants follow the same order, starting
with states that have no query. Class order in the markup has no effect on this priority.

The layer order reverses for important declarations. Faifo places important
utilities in separate sublayers so they still follow base, responsive, then
state precedence within the utility API. Write `md:hover:p-6!` or `md:hover:!p-6`.

## Build a card

Each card uses `gap-2`, `text-balance` and `shadow-sm` from the prebuilt scale.
The runtime generates `p-[13px]` and `md:grid-cols-2`. Open a preview on its
own to use the full window width. At 48rem, the details move beside the heading
and `md:p-6` takes precedence over the arbitrary padding. Select **Review steps**
to open the native disclosure and see the `table-fixed` checklist.
`group-open:rotate-90` turns the SVG chevron, and
`motion-safe:transition-transform` animates the turn when reduced motion is off.

### ketjs-view

{{css-api-preview:ketjs-view}}

### Vanilla

{{css-api-preview:vanilla}}

### React example

{{css-api-preview:react}}

## Tailwind v4 coverage

The matrix checks a sample of Tailwind v4 class names against the Faifo
generator. A group is supported when the generator accepts every sample, partial
when it accepts some, and unavailable when it accepts none. Generated values and
styles follow Faifo's design tokens and cascade.

{{css-api-coverage}}

## Differences from Tailwind

- **Configuration.** Faifo has no utility configuration file. Theme the
  underlying Faifo tokens and use arbitrary values for one-off application styles.
- **Scales.** Named values use Faifo's spacing, typography, color, elevation and
  layer scales. For example, use `bg-surface` or `bg-accent` for a theme-aware color.
- **Breakpoints.** Faifo's `sm`, `md`, `lg`, `xl` and `2xl` thresholds are
  42, 48, 64, 75 and 96rem. The legacy `sm` and `xl` queries start just above
  their thresholds. Tailwind's defaults are 40, 48, 64, 80 and 96rem.
  See [Tailwind's breakpoint table](https://tailwindcss.com/docs/responsive-design).
- **Cascade.** Utilities belong to `faifo.api`, between `faifo.app` and
  `faifo.user`. Matching state variants outrank plain responsive variants,
  which outrank base utilities. See [Cascade order](#cascade-order).
- **Delivery.** `faifo-design/api.css` contains the named static groups and
  selected responsive and state variants, including `gap-4`, `md:gap-6`
  and `hover:bg-accent`. Use the engine via the [runtime or extractor](#generate-utilities-on-demand)
  for classes such as `2xl:grid`, `w-1/2`, `p-[13px]` and `md:hover:bg-accent`.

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

Use named colors for gradient stops. Slash opacity works with gradient stops,
shadows, rings and outlines, for example `from-accent/50` or `ring-accent/40`.
Add a position utility such as `from-10%` to move a stop, or `via-none` to clear
the middle stop. Filter and backdrop filter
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

Apply composable numeric features and text-shadow colors to the element that
uses them. For example, `ordinal tabular-nums` combines both numeric features
on one element, and an `ordinal` child of a `tabular-nums` parent uses only
`ordinal`. A `text-shadow-sm` child of a `text-shadow-accent` parent uses the
theme's default shadow color unless the child has its own color utility.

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
| Transforms | `hover:scale-105`, `scale-y-75`, `rotate-12`, `translate-4`, `translate-y-1/2`, `translate-none`, `skew-y-6`, `origin-top-right`, `perspective-near`, `transform-gpu`, `backface-hidden`, `transform-3d` |
| Input and text selection | `cursor-pointer`, `pointer-events-none`, `select-none`, `resize-y`, `appearance-none`, `accent-accent`, `caret-accent`, `field-sizing-content` |
| Scroll and touch | `scroll-smooth`, `scroll-mt-4`, `scroll-px-4`, `snap-x`, `snap-mandatory`, `snap-start`, `touch-pan-x`, `touch-pinch-zoom` |
| Display preferences | `scheme-light-dark`, `forced-color-adjust-none` |
| Tables | `border-collapse`, `border-separate`, `border-spacing-x-2`, `table-fixed`, `caption-bottom` |
| SVG paint | `fill-none`, `fill-accent`, `stroke-current`, `stroke-2` |
| Generated content and rendering | `content-none`, `content-['Ready']`, `contain-paint`, `will-change-transform` |

The motion rules use Faifo's semantic duration and easing tokens and activate
under `prefers-reduced-motion: no-preference` by default. Use `motion-safe:`
or `motion-reduce:` to choose the preference explicitly. Within a Faifo scope,
the reset still shortens animations and transitions for reduced motion.
`transition-none` and `animate-none` also work when the user requests reduced motion. The individual
CSS properties for scale, rotate and translate compose with the skew and GPU
utilities on the same element. Animation presets apply their keyframes to
`transform`, so a class such as `-translate-x-1/2` keeps an element centered
while it bounces. An axis-specific class can override that axis of a scale,
translation or border-spacing utility. Use `contain-layout contain-paint` to
apply both kinds of containment. A single arbitrary value, such as
`scale-[1.7]` or `translate-[calc(1rem_+_2px)]`, sets both axes. Space-separated
values such as `scale-[1_2]`, `translate-[3px_7px]` and
`border-spacing-[2px_4px]` are written directly to the CSS property.

The static sheet includes the named animation, transition and easing presets,
common durations from 75 to 1000 ms, and `hover:scale-105`. Use the engine for
delays, arbitrary values, scroll spacing, table border spacing, translations,
semantic SVG, accent and caret colors, and unbundled transforms and variants.
Paint colors accept slash opacity, for example `fill-accent/50` and
`caret-accent/75`.

For an arbitrary form, replace
the word inside brackets with a CSS value. When a prefix is shared, use an
explicit hint if needed, for example `text-[length:13px]`. A negative form is
available for the indicated scales and arbitrary values.

{{css-api-reference}}
