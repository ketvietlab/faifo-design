# Platform examples

The Examples section of the documentation site compares scenarios across ketjs-view, vanilla and React.

| Folder | Scenario |
| --- | --- |
| `form` | Edit a record, validate its fields and submit it. |
| `list` | Search with SearchFilter and display results in FaifoTable. |
| `islands` | Open a Lightbox and choose a record with RelationSelect. |
| `room-plan` | Scroll and walk a timeline of 320 rooms, filter it and open a stay in a Peek (ketjs-view). |
| `todo` | Add, complete, filter and remove tasks in a list. |

Place each example in `examples/<platform>/<scenario>/`. Platform folders are
`ketjs-view`, `vanilla` and `react`. Use one browser entry named `entry.tsx`, `entry.ts`,
`entry.jsx` or `entry.js` and put any companion files beside it or in subdirectories.
Use public package imports and fictional, English-language fixture data.

The entry imports `faifo-design/styles.css` and mounts into the preview document's
`#example-root` element. Use `faifo-design` with ketjs-view, the public HTML and runtime
entry points for vanilla, and `faifo-design/react` with React DOM for React. Each example
owns its event listeners and runtime setup in its own iframe.

Run `npm ci`, `npm run build` and `npm run docs:build` from the repository root. The
docs build uses esbuild to bundle entries for browsers and compiles JSX with the
platform's JSX runtime. React and React DOM are dev dependencies of the docs workspace.
A scenario page reads its highlighted source from its own directory at build time.
A scenario without an entry remains linked and shows “Coming soon”.
Keep each scenario's shared description, walkthrough and component links in
`packages/docs/site/examples.mjs`. The same content appears across platforms.

Run `npm run docs:preview` after building to try the pages. Run `npm run docs:test` to
check that editing the entry and companion files updates the displayed source.
