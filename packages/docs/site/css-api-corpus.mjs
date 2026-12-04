// Representative Tailwind v4 class spellings. The expected results are curated
// separately from the engine so a change in support requires an explicit review.
// See https://tailwindcss.com/docs/styling-with-utility-classes

/**
 * @typedef {{ className: string, status: 'supported' | 'unsupported', reason: string }} CorpusEntry
 */

/** @param {'supported' | 'unsupported'} status @param {string} reason @param {string} classes */
function cases(status, reason, classes) {
  return classes
    .trim()
    .split(/\s+/u)
    .map((className) => ({ className, status, reason }))
}

/** @param {string} classes */
const supported = (classes) => cases('supported', 'The Faifo engine generates a rule.', classes)

/** @param {string} reason @param {string} classes */
const unsupported = (reason, classes) => cases('unsupported', reason, classes)

/** @type {Readonly<Record<string, readonly CorpusEntry[]>>} */
export const cssApiCorpus = {
  Layout: [
    ...supported(`
      aspect-auto aspect-square aspect-video aspect-3/2 aspect-[4/3] columns-2 columns-3 columns-auto
      columns-xs columns-3xs break-after-page break-after-avoid break-before-column break-before-auto
      break-inside-avoid break-inside-avoid-page box-border box-content block inline-block inline
      flex inline-flex grid inline-grid hidden contents flow-root list-item table inline-table
      float-start float-end float-right float-none clear-both clear-left isolate isolation-auto
      object-cover object-contain object-scale-down object-top-left object-[25%_75%] overflow-clip
      overflow-x-auto overflow-y-scroll overscroll-none overscroll-x-contain overscroll-y-auto static
      relative absolute fixed sticky inset-0 inset-x-2 inset-y-4 inset-s-2 inset-e-auto -top-4
      right-1/2 bottom-full left-auto visible invisible collapse z-auto z-[17]
    `),
    ...unsupported(
      'Box-decoration-break utilities are outside the current utility set.',
      `
      box-decoration-clone box-decoration-slice
    `,
    ),
    ...unsupported(
      'Z-index uses named Faifo layers.',
      `
      z-10 z-50
    `,
    ),
  ],
  'Flexbox & Grid': [
    ...supported(`
      basis-4 basis-1/2 basis-full basis-auto flex-row flex-row-reverse flex-col flex-col-reverse
      flex-nowrap flex-wrap flex-wrap-reverse flex-1 flex-2 flex-auto flex-initial flex-none grow
      grow-0 grow-3 shrink shrink-0 shrink-2 order-1 order-first order-last order-none -order-2
      grid-cols-1 grid-cols-3 grid-cols-13 grid-cols-none grid-cols-subgrid grid-rows-2
      grid-rows-subgrid grid-cols-[1fr_2fr] col-auto col-span-2 col-span-full col-start-2 col-end-4
      row-auto row-span-2 row-start-1 row-end-3 grid-flow-row grid-flow-col-dense auto-cols-auto
      auto-rows-min gap-2 gap-x-4 gap-y-6 justify-start justify-between justify-evenly
      justify-items-center justify-items-end-safe justify-self-end items-center items-baseline
      self-start self-stretch content-between place-content-center place-items-stretch
      place-self-auto
    `),
    ...unsupported(
      'The fractional auto-track keyword is unavailable.',
      `
      auto-cols-fr auto-rows-fr
    `,
    ),
    ...unsupported(
      'Safe centering is unavailable for justify-content.',
      `
      justify-center-safe
    `,
    ),
    ...unsupported(
      'Last-baseline alignment is unavailable.',
      `
      items-baseline-last
    `,
    ),
    ...unsupported(
      'The normal alignment keyword is unavailable.',
      `
      content-normal
    `,
    ),
  ],
  Spacing: [
    ...supported(`
      p-0 p-2 p-4 p-6 p-12 px-4 py-6 ps-2 pe-4 pt-6 pb-0 pl-2 pr-2 p-[13px] p-(--my-gap) m-0 m-4
      m-auto -m-2 mx-auto my-6 ms-2 me-4 mt-2 -mb-4 ml-auto mr-0 space-x-2 space-y-4 space-x-reverse
      space-y-reverse -space-x-2 space-y-px
    `),
    ...unsupported(
      'Padding uses the Faifo spacing scale or an arbitrary length.',
      `
      p-96 p-px
    `,
    ),
  ],
  Sizing: [
    ...supported(`
      size-4 size-full size-1/2 w-0 w-2 w-4 w-1/2 w-2/3 w-auto w-full w-min w-max w-fit w-dvw
      w-screen w-3xs w-[13rem] min-w-0 min-w-full min-w-min max-w-none max-w-full max-w-fit max-w-xs
      max-w-prose h-4 h-1/2 h-auto h-full h-screen h-dvh h-svh h-lvh min-h-0 min-h-full min-h-dvh
      max-h-none max-h-full max-h-dvh
    `),
    ...unsupported(
      'Logical width and height utilities are unavailable.',
      `
      inline-4 block-4 min-inline-4 max-block-4
    `,
    ),
  ],
  Typography: [
    ...supported(`
      font-sans font-serif font-mono font-normal font-medium font-semibold font-bold font-[450]
      text-xs text-sm text-base text-lg text-xl text-2xl text-sm/6 text-lg/[1.2] text-left
      text-center text-right text-justify text-start text-end text-[#ff0000]/50 antialiased
      subpixel-antialiased italic not-italic font-stretch-condensed font-stretch-125% ordinal
      slashed-zero lining-nums oldstyle-nums proportional-nums tabular-nums diagonal-fractions
      stacked-fractions normal-nums tracking-tight tracking-wide tracking-widest leading-tight
      leading-[1.2] line-clamp-2 line-clamp-none list-image-none list-inside list-outside list-disc
      list-decimal list-none underline overline line-through no-underline decoration-dotted
      decoration-wavy decoration-2 underline-offset-2 underline-offset-auto uppercase lowercase
      capitalize normal-case truncate text-clip text-ellipsis text-nowrap text-wrap text-balance
      text-pretty indent-2 -indent-2 align-top align-middle whitespace-normal whitespace-nowrap
      whitespace-break-spaces break-normal break-all break-keep wrap-break-word wrap-anywhere
      hyphens-auto
    `),
    ...unsupported(
      'Faifo uses its own font-weight scale.',
      `
      font-light font-black
    `,
    ),
    ...unsupported(
      'Faifo uses its own type-size scale.',
      `
      text-9xl
    `,
    ),
    ...unsupported(
      'Named colors use the Faifo palette.',
      `
      text-red-500 decoration-red-500
    `,
    ),
    ...unsupported(
      'This keyword is unavailable in the Faifo text-color scale.',
      `
      text-current text-inherit text-transparent
    `,
    ),
    ...unsupported(
      'Standalone line heights use the Faifo leading and line scales.',
      `
      leading-none leading-6
    `,
    ),
    ...unsupported(
      'The content property is available through arbitrary property syntax.',
      `
      content-none
    `,
    ),
    ...unsupported(
      'Tab size is available through arbitrary property syntax.',
      `
      tab-4
    `,
    ),
  ],
  Backgrounds: [
    ...supported(`
      bg-current bg-transparent bg-[#ff0000]/50 bg-none bg-cover bg-contain bg-center bg-top-left
      bg-scroll bg-fixed bg-local bg-repeat bg-no-repeat bg-repeat-x bg-origin-border bg-clip-text
      bg-clip-padding bg-linear-to-r bg-linear-45 bg-radial bg-conic-180 from-10% via-50% to-90%
      from-[#ff0000] bg-[url(/pattern.svg)]
    `),
    ...unsupported(
      'Named colors use the Faifo palette.',
      `
      bg-red-500 from-red-500 via-purple-500 to-blue-500
    `,
    ),
  ],
  Borders: [
    ...supported(`
      rounded-none rounded-xs rounded-md rounded-lg rounded-full rounded-t-lg rounded-ss-sm
      rounded-br-[13px] border border-0 border-2 border-4 border-[3px] border-solid border-dashed
      border-hidden border-t-2 border-x-2 border-b-0 border-e-4 border-current divide-x divide-y-2
      divide-x-reverse divide-dashed outline outline-2 outline-dashed outline-hidden outline-none
      outline-offset-2 -outline-offset-2 ring ring-2 ring-inset ring-offset-2 inset-ring-2
    `),
    ...unsupported(
      'Named colors use the Faifo palette.',
      `
      border-red-500 border-s-red-500 divide-red-500 outline-red-500 ring-red-500 ring-offset-red-500
      inset-ring-red-500
    `,
    ),
  ],
  Effects: [
    ...supported(`
      opacity-[.42] shadow-none shadow-xs shadow-sm shadow-md shadow-lg shadow-2xl inset-shadow-sm
      inset-shadow-none mix-blend-multiply mix-blend-plus-lighter bg-blend-overlay
    `),
    ...unsupported(
      'Faifo opacity utilities use named tokens or arbitrary values.',
      `
      opacity-0 opacity-50 opacity-100
    `,
    ),
    ...unsupported(
      'Named colors use the Faifo palette.',
      `
      shadow-red-500
    `,
    ),
    ...unsupported(
      'Mask utilities are outside the current utility set.',
      `
      mask-none mask-linear-45 mask-cover mask-no-repeat
    `,
    ),
  ],
  Filters: [
    ...supported(`
      filter filter-none blur-none blur-sm blur-lg blur-[2px] brightness-110 contrast-125 grayscale
      grayscale-0 hue-rotate-30 -hue-rotate-30 invert saturate-150 sepia drop-shadow-sm
      drop-shadow-none backdrop-filter-none backdrop-blur-sm backdrop-brightness-110
      backdrop-contrast-125 backdrop-grayscale backdrop-hue-rotate-30 backdrop-invert
      backdrop-opacity-50 backdrop-saturate-150 backdrop-sepia
    `),
  ],
  Tables: [
    ...unsupported(
      'Table styling utilities are outside the current utility set.',
      `
      table-auto table-fixed border-collapse border-separate border-spacing-2 border-spacing-x-4
      caption-top caption-bottom
    `,
    ),
  ],
  'Transitions & Animation': [
    ...unsupported(
      'Transition and animation utilities are outside the current utility set.',
      `
      transition transition-all transition-colors transition-opacity transition-shadow
      transition-transform transition-none transition-discrete duration-100 duration-300 duration-700
      delay-150 ease-linear ease-in ease-out ease-in-out animate-none animate-spin animate-ping
      animate-pulse animate-bounce animate-[spin_2s_linear_infinite]
    `,
    ),
  ],
  Transforms: [
    ...unsupported(
      'Transform and 3D utilities are outside the current utility set.',
      `
      transform transform-none transform-gpu transform-3d transform-flat origin-center
      origin-top-right translate-x-4 -translate-y-1/2 translate-z-2 scale-95 scale-x-110 scale-y-75
      rotate-45 -rotate-90 rotate-x-45 skew-x-6 -skew-y-3 perspective-none perspective-distant
      perspective-origin-center backface-hidden
    `,
    ),
  ],
  Interactivity: [
    ...unsupported(
      'Interactivity utilities are outside the current utility set.',
      `
      appearance-none appearance-auto accent-current accent-red-500 caret-current caret-red-500
      cursor-pointer cursor-not-allowed field-sizing-content pointer-events-none resize resize-none
      resize-x scroll-auto scroll-smooth scroll-m-2 scroll-mt-4 scroll-p-2 scroll-pt-4 snap-x
      snap-mandatory snap-start snap-always touch-none touch-pan-x select-none select-text select-all
      will-change-transform
    `,
    ),
  ],
  SVG: [
    ...unsupported(
      'SVG fill and stroke utilities are outside the current utility set.',
      `
      fill-none fill-current fill-red-500 fill-[#ff0000] stroke-none stroke-current stroke-1 stroke-2
      stroke-[3] stroke-red-500
    `,
    ),
  ],
  Accessibility: [
    ...supported(`
      sr-only not-sr-only
    `),
    ...unsupported(
      'Forced-color adjustment utilities are outside the current utility set.',
      `
      forced-color-adjust-none forced-color-adjust-auto
    `,
    ),
  ],
  Variants: [
    ...supported(`
      sm:block md:grid lg:flex xl:block 2xl:block max-lg:hidden md:max-lg:grid min-[900px]:block
      max-[600px]:block hover:block focus:flex focus-visible:grid active:block dark:block
      group-hover:block aria-expanded:block [&>*]:p-2 [@media(min-width:900px)]:p-2
      md:[&>*]:hover:p-2 @container @container/card @sm:flex @md:flex @sm/card:p-2 @max-md:block
    `),
    ...unsupported(
      'Faifo opacity utilities use named tokens or arbitrary values.',
      `
      disabled:opacity-50
    `,
    ),
    ...unsupported(
      'Named group variants are unavailable.',
      `
      group-hover/menu:block
    `,
    ),
    ...unsupported(
      'Peer variants are unavailable.',
      `
      peer-checked:block
    `,
    ),
    ...unsupported(
      'The engine accepts named boolean ARIA attributes.',
      `
      aria-[sort=ascending]:block
    `,
    ),
    ...unsupported(
      'Data attribute variants are unavailable.',
      `
      data-[state=open]:block
    `,
    ),
    ...unsupported(
      'Use an arbitrary selector for this state or pseudo-element.',
      `
      first:block last:block odd:block even:block before:block after:block not-hover:block
      has-[input:checked]:block focus-within:block
    `,
    ),
    ...unsupported(
      'Use an arbitrary at-rule for this condition.',
      `
      motion-safe:block motion-reduce:block print:block forced-colors:block
      supports-[display:grid]:grid
    `,
    ),
    ...unsupported(
      'Named direction variants are unavailable.',
      `
      rtl:block
    `,
    ),
  ],
  'Class syntax': [
    ...supported(`
      p-4! !p-4 text-(length:--size) [mask-type:luminance] [--my-var:10px]
    `),
    ...unsupported(
      'Removed in Tailwind v4. Use the slash opacity modifier.',
      `
      bg-opacity-50 text-opacity-50
    `,
    ),
    ...unsupported(
      'Use the current utility name for this property.',
      `
      flex-shrink-0 overflow-ellipsis
    `,
    ),
  ],
}
