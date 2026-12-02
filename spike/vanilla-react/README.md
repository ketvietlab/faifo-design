This is a **spike, not for merge**. It compiles the existing Faifo Button, Field and
ContentCard source twice, using ketjs-view for HTML strings and a private JSX runtime
adapter for React. It mounts the existing Lightbox island inside a React host. All
prototype code and React dependencies live under this directory.

## HTML comparison

| Fixture | All raw HTML differences | Cause |
| --- | --- | --- |
| Button (disabled submit) | `formnovalidate="true" disabled="true"` → `formNoValidate="" disabled=""` | The adapter maps the prop to `formNoValidate`, which React emits with that spelling on the server. The renderers use different values for present boolean attributes. HTML parsing treats the name case-insensitively and both values as true. |
| Field (required select with placeholder and selected option) | `required="true"`, placeholder `disabled="true"` and chosen option `selected="true"` each become empty attribute values. | The adapter transfers option selection to the select's `defaultValue`. React derives the same selected option and serializes true booleans as empty attributes. `for="status"` matches after the `htmlFor` prop mapping. The keyed `each()` options keep their order and React keys stay out of the HTML. |
| ContentCard (linked, selected, with image and styled body) | React prefixes `<link rel="preload" as="image" href="/desk.png"/>`, closes the image with `/>`, and rewrites `font-weight: 600; --fixture-width: 2rem;` to `font-weight:600;--fixture-width:2rem`. | React's server renderer preloads the eager image, emits a self-closing void tag and serializes the converted style object. The two CSS declarations have the same values. `class` and `tabindex` match in HTML after the React prop mapping. |

The script asserts byte equality after accounting for the listed differences. React also
emits one development warning because `Icon` maps SVG paths directly without keys.
The adapter supplies keys for `each()`. Raw JSX arrays still need explicit keys.

## Lightbox lifecycle

`node spike/vanilla-react/run.mjs` passed with React and jsdom. React Strict Mode's
effect replay left one live Lightbox in the DOM. The test opened the image, verified close
button focus, navigated with ArrowRight, and changed an attribute on the React host.
The thumbnail node and open image survived that re-render. Escape closed the viewer
and returned focus. Replacing the config object remounted the island and reset its
state. Unmounting while open removed the island DOM and released the capture-phase
document listener. A click on a thumbnail retained from the old mount had no effect.

The negative control rendered React text into the same host while the viewer was open.
React removed the descendants with Lightbox's `data-ui` hooks, but the island still
intercepted Escape until it was disposed. Give React ownership of the outer element
and reserve its entire child tree for ketjs-view. Keep the config identity stable
when preserving the viewer state matters. This check covers ownership, keyboard
events and focus in jsdom. Pointer gestures and visual rendering were outside the check.

## Bundle measurements

Production ESM, browser target ES2022, esbuild 0.28.2, gzip level 9. Sizes are bytes.
The existing-host entries externalize React and its JSX runtime. The standalone React
entries include the client root and React. The vanilla entry includes the ketjs-view
static string renderer. All entries include the same specimens and exclude CSS,
fonts, images and source maps. Both renderers share one copy of the generated
glyph data when bundled together.

| Entry | Minified | Gzip | Minified bytes from ketjs-view |
| --- | ---: | ---: | ---: |
| Vanilla string | 168,270 | 53,196 | 8,403 |
| React markup, existing React host | 160,762 | 48,954 | 0 |
| React markup + Lightbox, existing React host | 180,893 | 56,910 | 14,406 |
| React markup, standalone client | 353,479 | 109,575 | 0 |
| React markup + Lightbox, standalone client | 373,605 | 117,241 | 14,457 |

Wrapping Lightbox adds **20,131 minified / 7,956 gzip bytes** to an existing React
app's markup entry. The standalone delta is **20,126 minified / 7,666 gzip bytes**.
The esbuild attribution isolates the minified ketjs-view contribution. The gzip
delta includes Lightbox, the wrapper and the runtime compressed together.

## Recommendation

- **Dual-compile static markup.** All three specimens share the source, and the React
  entry adds zero ketjs-view bytes. In a host that already has React the markup entry
  is 4,242 gzip bytes smaller than the measured vanilla string entry. Keep the string
  path for hosts without React. A standalone React client ships an additional 56,379
  gzip bytes versus that string entry, and provides client reconciliation. Prefer
  compiling the shared source over maintaining duplicate React component markup.
  Before generalizing, validate form state and event semantics, use explicit JSX list
  keys, and use structured styles or a real CSS parser. This adapter only covers the
  cases exercised here.
- **Wrap Lightbox behind an optional entry initially.** The detached child tree passed
  the lifecycle checks, with a measured cost of about 8 KB gzip in an existing React
  host. A React rewrite could remove the ketjs-view client payload if it is the last
  consumer, but the rewrite's size is unmeasured and it would need to reproduce
  keyboard, focus, zoom, pan and pinch behavior. Revisit native React if a measured
  budget or a need for React to reconcile the viewer's children warrants it.

## Reproduce

```sh
npm ci
npm ci --prefix spike/vanilla-react
node spike/vanilla-react/run.mjs
npx biome format spike/vanilla-react
npx biome lint spike/vanilla-react
npm run check
npm run design:governance:check
```

The spike uses ketjs-view 1.0.0-rc.1, React 19.2.7 and jsdom 27.4.0.
