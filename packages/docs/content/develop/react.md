---
title: "Using React"
description: "Server rendering, hydration and DOM interactions with Faifo Design in React."
group: "Start"
order: 4
---

In an existing React project, install Faifo Design:

```sh
npm install faifo-design
```

The React entry uses the app's existing React and React DOM installations.
Faifo Design declares both as optional peer dependencies at `^19.2.0`.

Import markup components from `faifo-design/react`. Load the stylesheet once
and set `data-faifo-design` on the application root.

```tsx
import { Button, Field, Stack } from 'faifo-design/react'
import 'faifo-design/styles.css'

export function ProjectForm() {
  return (
    <main data-faifo-design>
      <form action="/projects" method="post">
        <Stack
          items={[
            <Field key="name" id="project-name" name="name" label="Name" required />,
            <Button key="submit" type="submit" label="Save project" />,
          ]}
        />
      </form>
    </main>
  )
}
```

The React entry accepts React nodes for component slots. Give changing lists
stable React keys. Form values and checked states supplied to Faifo components
are initial values. Native controls and browser form submission own subsequent
edits.

The React entry exports markup components. For string helpers, import
`qrSvg` and `searchFilterRuleLabel` from `faifo-design/html`. Use a React
fragment to group React nodes.

Use your framework's server renderer and hydration entry points. Attach the
same [DOM interaction runtime](/develop/runtime/) after hydration commits. An
effect in the React root can attach it and return its cleanup function.

```tsx
import { useEffect } from 'react'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

export function FaifoInteractions() {
  useEffect(() => attachDesignSystemInteractions(document), [])
  return null
}
```

Mount this component once. Keep the server and client props equivalent at the
hydration boundary.

## Mount stateful islands

Each wrapper renders an empty `div` on the server and on the first client
render. After hydration, its effect mounts the standalone island inside that
host. Leave the descendants to the island. It handles its own interactions and
cleans up when the component unmounts. In frameworks with React Server
Components, import island wrappers from a client component.

| React component | Props |
| --- | --- |
| `FaifoGridIsland` | `id`, `config`, `onChange`, `onEditingChange` |
| `FaifoTableIsland` | `id`, `config`, `onSelectionChange` |
| `LightboxIsland` | `id`, `config`, `onChange` |
| `RelationSelectIsland` | `id`, `config`, `onChange`, `onCreate` |
| `SearchFilterIsland` | `id`, `config`, `onApply` (required), `ref` (`pending()` and `cancel()`) |

```tsx
import { LightboxIsland, type LightboxMountProps } from 'faifo-design/react'

const gallery: LightboxMountProps['config'] = {
  items: [{ src: '/images/tea.jpg', alt: 'Tea leaves' }],
  labels: {
    open: 'Open {alt}',
    close: 'Close',
    previous: 'Previous image',
    next: 'Next image',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    counter: '{index} / {total}',
  },
}

export function ProductGallery() {
  return <LightboxIsland id="product-gallery" config={gallery} />
}
```

The islands are uncontrolled. Give each mounted island a unique `id`. Keep `id` and the `config` reference stable to
preserve local state through parent renders. You can change callbacks without
resetting the island. Change `id` or supply a new `config` object to replace it.
The wrappers use ketjs-view for the island subtree and follow the same supported
configurations, callbacks and replacement behavior as the [standalone mount API](/develop/vanilla/#mount-stateful-islands).

Set `config.labels.createNamed` and pass `onCreate` to a single `RelationSelectIsland`
to offer creation for a new name. The callback takes the trimmed query and returns
the option to select or a promise for it. Rerendering with a different `onCreate`
and the same `id` and `config` keeps the current search and selection.
