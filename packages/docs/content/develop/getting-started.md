---
title: "Getting started"
description: "Install the package, load the stylesheet and render a first screen."
group: "Start"
order: 2
---

## Install

```bash
npm install faifo-design @faifoapp/ketjs-view
```

Configure TypeScript to compile JSX for ketjs-view:

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@faifoapp/ketjs-view"
  }
}
```

## Load the stylesheet

Import the stylesheet once, from the CSS your application already bundles:

```css
@import "faifo-design/styles.css";
```

The fonts are embedded in the file, so there is nothing else to serve. If the page sends a
content security policy, allow `data:` in `font-src`.

## Mark the root

Components are styled inside an element that carries `data-faifo-design`. Put it on the
application root:

```tsx
import { Button, Stack, Surface, Text } from 'faifo-design'
import { iconPlus } from 'faifo-design/icons'

export const view = () => (
  <main data-faifo-design>
    <Surface
      title="Orders"
      actions={<Button label="Create order" variant="primary" icon={iconPlus} />}
      body={
        <Stack
          items={[
            <Text as="p" variant="bodyMd">
              Nothing is waiting for you.
            </Text>,
          ]}
        />
      }
    />
  </main>
)
```

## Attach the runtime

A page that is rendered on the server gets its interactions from one script:

```html
<script type="module" src="/path/to/faifo-design/runtime/auto.js"></script>
```

or, from your own entry module:

```ts
import { attachDesignSystemInteractions } from 'faifo-design/runtime'

attachDesignSystemInteractions(document)
```

Without the runtime, links, forms, tabs and tables still work: they are native. What you lose
is the enhancement: menus that position themselves, focus management in dialogs, calendars.

## Choose a theme

The stylesheet follows the system colour scheme. Pin one with `data-theme`:

```html
<html data-theme="dark">
```

## Next

- [Using plain HTML](/develop/vanilla/) covers string rendering and adding interactions in the browser.
- [Using ketjs-view](/develop/ketjs-view/) covers server rendering, static sites and islands.
- [Using React](/develop/react/) covers server rendering, hydration and browser interactions in a React host.
- [Styles and theming](/develop/styles/) explains the layers and what you may override.
- [Components](/components/) is the reference.
