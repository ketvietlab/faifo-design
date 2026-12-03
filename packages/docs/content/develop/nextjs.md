---
title: "Using Next.js"
description: "Use Faifo Design in the Next.js App Router with server-rendered markup and client-side interactions."
group: "Start"
order: 4.5
---

## Install

In an existing Next.js project, install Faifo Design:

```sh
npm install faifo-design
```

`faifo-design/react` uses the React and React DOM versions already installed in
your app. Faifo Design declares both as optional peer dependencies and supports
version 19.2 or later in the React 19 line (`^19.2.0`).

The npm package works with the default App Router build. The setup below uses
no `next.config` customization or `transpilePackages` entry.

## Set up the App Router

Import the global stylesheet in `app/layout.tsx`. Scope the design system to
the application with `data-faifo-design`.

```tsx
import type { ReactNode } from 'react'
import 'faifo-design/styles.css'
import { FaifoInteractions } from './faifo-interactions'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body data-faifo-design>
        <FaifoInteractions />
        {children}
      </body>
    </html>
  )
}
```

In `app/faifo-interactions.tsx`, attach the [DOM interaction runtime](/develop/runtime/)
from a Client Component. Render it once in the layout. The effect returns the
cleanup function.

```tsx
'use client'

import { useEffect } from 'react'
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

export function FaifoInteractions() {
  useEffect(() => attachDesignSystemInteractions(document), [])
  return null
}
```

## Render markup on the server

`app/page.tsx` is a Server Component. Keep it free of the `'use client'` directive
and import markup components such as `Button`, `Field` and `Stack` directly from
`faifo-design/react`. A Server Component can render a Client Component such as
`ProductGallery`. The import of `./product-gallery` crosses the server/client
boundary because that module declares `'use client'`.

The `<aside data-faifo-design data-theme="dark">` creates a nested Faifo scope.
The gallery uses the dark theme inside that scope. The rest of the page follows
the application theme.

```tsx
import { Button, Field, Stack } from 'faifo-design/react'
import { ProductGallery } from './product-gallery'

export default function Page() {
  return (
    <main>
      <Stack
        items={[
          <Field key="name" id="project-name" name="name" label="Name" required />,
          <Button key="save" type="submit" label="Save project" />,
        ]}
      />
      <aside data-faifo-design data-theme="dark">
        <ProductGallery />
      </aside>
    </main>
  )
}
```

## Mount an island on the client

Import `LightboxIsland`, `RelationSelectIsland`, `SearchFilterIsland`,
`FaifoTableIsland` or `FaifoGridIsland` from a module with a `'use client'`
directive. Define browser callbacks inside that boundary and pass serializable
data from Server Components.

For this `app/product-gallery.tsx`, place an image named `tea.svg` in
`public/images/`.

```tsx
'use client'

import { LightboxIsland, type LightboxMountProps } from 'faifo-design/react'

const gallery: LightboxMountProps['config'] = {
  items: [{ src: '/images/tea.svg', alt: 'Tea leaves' }],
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

The server and the first client render both emit an empty host. The island
mounts in an effect after hydration and owns the contents of that host. Use a
unique island `id` and keep the `id` and `config` reference stable to preserve
the island's local state across renders.

Keep markup and initial props equivalent on the server and during hydration.
Use stable keys for lists and read browser-only state after hydration. Faifo
form values and checked states are initial values. Native controls manage
subsequent edits. See [Using React](/develop/react/) for the wrapper props and
lifecycle.

## Theme and dark mode

The application scope follows the system colour scheme by default. Set
`data-theme="light"` or `data-theme="dark"` on the root or on another
`data-faifo-design` scope, as the page example does. If you persist a theme,
render the chosen attribute consistently on the server and during hydration.

The stylesheet declares the layers in this order:

```css
@layer faifo.reset, faifo.theme, faifo.app, faifo.api, faifo.user;
```

Put application overrides in `faifo.user`. See [Styles and theming](/develop/styles/)
for details on scope, tokens and cascade layers.

## Pages Router

Import `faifo-design/styles.css` in `pages/_app.tsx`, wrap the page in a
`data-faifo-design` element and render `FaifoInteractions` inside that wrapper.
Pages Router components can import the React markup components and use the same
island wrappers. The islands mount after hydration in this router too.
