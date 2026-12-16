import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Icon } from 'faifo-design'
import { renderToString } from '@faifoapp/ketjs-view'
import { CataloguePage, PrimitiveHarness, componentRegistry, primitiveSections } from 'faifo-design/catalogue'
import { iconSearch } from '../packages/faifo-design/src/icons/index.ts'

const render = (view: Parameters<typeof renderToString>[0]) =>
  renderToString(view).replace(/<!--.*?-->/gs, '')
const sheet = (path: string) => readFileSync(`packages/faifo-design/src/${path}`, 'utf8')

test('icon optical sizes preserve decorative and labelled SVG semantics', () => {
  const small = render(<Icon icon={iconSearch} size="small" />)
  const standard = render(<Icon icon={iconSearch} />)
  const large = render(<Icon icon={iconSearch} size="large" label="Search" tone="muted" />)
  for (const [html, size] of [
    [small, 16],
    [standard, 20],
    [large, 24],
  ] as const) {
    assert.ok(html.includes(`viewBox="0 0 ${size} ${size}"`))
    assert.match(html, /fill="currentColor"/)
    assert.match(html, /<path d="[^"]+"/)
    assert.match(html, /focusable="false"/)
  }
  assert.match(small, /aria-hidden="true"/)
  assert.match(large, /role="img"/)
  assert.match(large, /aria-label="Search"/)
  assert.match(large, /data-tone="muted"/)
  assert.doesNotMatch(large, /aria-hidden=/)
})

test('primitive harness covers every registered primitive exactly once', () => {
  const covered = primitiveSections.flatMap((section) => [...section.components])
  const registered = componentRegistry
    .filter((component) => component.source.startsWith('primitives/'))
    .map((component) => component.name)
  assert.deepEqual([...covered].sort(), registered.sort())
  const html = render(<PrimitiveHarness />)
  for (const section of primitiveSections) {
    assert.match(
      html,
      new RegExp(`id="primitive-${section.id}" aria-labelledby="primitive-${section.id}-title"`),
    )
    assert.ok(html.includes(`href="#primitive-${section.id}"`))
  }
  for (const hook of [
    'action',
    'avatar',
    'badge',
    'code',
    'code-block',
    'count-badge',
    'media-label',
    'tag',
    'tag-add',
    'text',
    'field',
    'breadcrumbs',
    'nav-item',
    'tabs',
    'tab',
    'tab-panel',
    'tabbed-view',
    'empty',
    'loading',
    'notice',
    'progress',
  ]) {
    assert.ok(html.includes(`data-ui="${hook}"`), `missing ${hook} sample`)
  }
})

test('primitive harness preserves native control states and accessible descriptions', () => {
  const html = render(<PrimitiveHarness />)
  const tag = (id: string) => html.match(new RegExp(`<[^>]+id="${id}"[^>]*>`))?.[0] ?? ''
  assert.match(tag('primitive-email'), /aria-invalid="true"/)
  assert.match(tag('primitive-email'), /aria-describedby="primitive-email-help primitive-email-error"/)
  assert.match(tag('primitive-reference'), /readonly/)
  assert.match(tag('primitive-owner'), /disabled/)
  assert.match(tag('primitive-region'), /^<select /)
  assert.match(tag('primitive-select-invalid'), /aria-invalid="true"/)
  assert.match(tag('primitive-select-invalid'), /aria-describedby="primitive-select-invalid-error"/)
  assert.match(tag('primitive-select-disabled'), /disabled/)
  assert.match(tag('primitive-notify'), /checked/)
  assert.match(html, /<button[^>]*disabled[^>]*aria-busy="true"[^>]*>.*?Opening project/s)
  assert.doesNotMatch(html, /<a[^>]*>[^<]*Opening project/)
  assert.match(html, /role="progressbar"[^>]*aria-label="Not started"[^>]*aria-valuenow="0"/)
  assert.match(html, /role="progressbar"[^>]*aria-label="All tasks complete"[^>]*aria-valuenow="100"/)
  assert.match(html, /data-ui="loading" role="status" aria-live="polite"/)
  assert.match(html, /data-tone="danger" role="alert"/)
})

test('primitive harness route tabs preserve preferences and associate the active panel', () => {
  for (const tab of ['overview', 'activity'] as const) {
    const html = render(<CataloguePage mode="primitives" theme="dark" density="compact" primitiveTab={tab} />)
    assert.match(html, /data-theme="dark" data-density="compact"/)
    assert.ok(html.includes(`/primitives?theme=dark&amp;density=compact&amp;tab=${tab}#primitive-navigation`))
    assert.ok(html.includes(`/primitives?tab=${tab}&amp;theme=light&amp;density=compact`))
    assert.match(html, new RegExp(`id="primitive-project-tabs-${tab}-tab"[^>]*aria-current="page"`))
    assert.match(
      html,
      new RegExp(`data-ui="tab-panel"[^>]*aria-labelledby="primitive-project-tabs-${tab}-tab"`),
    )
    assert.doesNotMatch(html, /role="tab(?:list)?"/)
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])
    assert.equal(new Set(ids).size, ids.length, 'all labels, controls and panels have unique ids')
    const references = [
      ...html.matchAll(/\s(?:for|aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g),
    ].flatMap((match) => match[1]!.split(' '))
    for (const id of references) assert.ok(ids.includes(id), `unresolved reference: ${id}`)
  }
})

test('primitive harness owns only its specimen layout and stays render-pure', () => {
  const css = sheet('catalogue/primitives.css')
  const hooks = [...css.matchAll(/\[data-ui="([^"]+)"\]/g)].map((match) => match[1]!)
  assert.ok(hooks.length > 0)
  assert.ok(hooks.every((hook) => hook.startsWith('primitive-')))
  const source = sheet('catalogue/primitives.tsx')
  assert.doesNotMatch(source, /\b(?:document|window|history|fetch)\s*[.(]/)
  assert.doesNotMatch(source, /<(?:button|input|select|textarea)\b/)
  const catalogue = sheet('catalogue/index.tsx')
  for (const hook of new Set(hooks)) assert.ok(catalogue.includes(`'${hook}'`), `${hook} is declared`)
})

test('the metric icon slot sizes SVGs nested inside caller markup', () => {
  assert.match(
    sheet('layouts/layout/styles.css'),
    /\[data-ui="metric"\] > \[data-ui="metric-icon"\] svg \{\s*inline-size: 1.125rem;\s*block-size: 1.125rem;/,
  )
})

test('list sort draws its own select chevron inside the control', () => {
  const chrome = sheet('patterns/list-chrome/styles.css')
  // The form overlays the shared chevron inside the native control.
  assert.match(
    chrome,
    /\[data-ui="list-sort-select"\] \{[^}]*grid-column: 1;[^}]*grid-row: 1;[^}]*appearance: none;[^}]*padding-inline: var\(--faifo-space-2\) var\(--faifo-space-8\);/,
  )
  assert.match(
    chrome,
    /\[data-ui="list-sort"\]\s*> \[data-ui="icon"\] \{[^}]*grid-column: 1;[^}]*grid-row: 1;[^}]*justify-self: end;[^}]*margin-inline-end: var\(--faifo-space-3\);[^}]*pointer-events: none;/,
  )
})

test('a field with a unit shades its whole frame on hover, not the entry inside it', () => {
  const fields = sheet('primitives/field/styles.css')
  assert.match(
    fields,
    /\[data-ui="field-input"\]:hover:not\(:focus-within, \[data-disabled="true"\]\) \{\s*background: var\(--faifo-input-bg-hover\);/,
  )
  // An invalid frame keeps its danger stroke under the pointer.
  assert.match(
    fields,
    /\[data-ui="field-input"\]:hover:not\(:focus-within, \[data-disabled="true"\], \[data-invalid="true"\]\) \{\s*--faifo-field-stroke: var\(--faifo-input-border-hover\);/,
  )
  // The entry's own hover outranks the frame's transparent entry, so the frame clears it again.
  assert.match(
    fields,
    /\[data-ui="field-input"\]\s*>\s*\[data-ui="field-control"\]:hover:not\(:focus-visible, :disabled\) \{\s*background: transparent;/,
  )
})

test('primitive content pressure is handled by component-owned CSS', () => {
  const fields = sheet('primitives/field/styles.css')
  assert.match(
    fields,
    /select\[data-ui="field-control"\]:has\(\+ \[data-ui="icon"\]\) \{[^}]*appearance: none;[^}]*padding-inline-end: var\(--faifo-space-8\);/,
  )
  assert.match(
    fields,
    / > select \+ \[data-ui="icon"\] \{[^}]*margin-inline-end: var\(--faifo-space-3\);[^}]*pointer-events: none;/,
  )
  // Every select stacks its label, so its chevron sits on the control's row (row 2) at every width.
  assert.match(fields, /\[data-kind="select"\] > select\[data-ui="field-control"\] \{\s*grid-row: 2;\s*\}/)
  assert.match(
    fields,
    /\[data-kind="select"\] > select \+ \[data-ui="icon"\] \{[^}]*grid-column: 1;\s*grid-row: 2;/,
  )
  // The control carries no side margins of its own and is dropped half the difference between
  // its box and the first line of the label, so it sits on that line instead of above it.
  assert.match(
    fields,
    /\[data-ui="field-option-input"\] \{[^}]*margin: calc\(\(var\(--faifo-line-sm\) - 1rem\) \/ 2\) 0 0;/,
  )
  assert.match(
    fields,
    /\[data-ui="field"\]:has\(> \[data-ui="field-options"\]\[data-orientation="vertical"\]\) \{\s*align-items: start;/,
  )
  const actions = sheet('primitives/actions/styles.css')
  for (const hook of ['action-leading', 'action-spinner']) {
    assert.match(actions, new RegExp(`\\[data-ui="${hook}"\\] \\{[^}]*flex: none;`))
  }
  // A disabled tertiary action (the end of a pager) keeps no frame: a fill would read as pressed.
  assert.match(
    actions,
    /\[data-variant="tertiary"\]:disabled \{\s*--faifo-action-stroke: transparent;\s*background: transparent;/,
  )
  const status = sheet('primitives/status/styles.css')
  assert.match(status, /\[data-ui="tag"\] \{[^}]*max-width: 100%;[^}]*overflow-wrap: anywhere;/)
  // A badge in a Stack or column keeps the width of its words instead of filling the track.
  assert.match(
    status,
    /\[data-ui="badge"\]\[data-pattern="badge"\] \{[^}]*inline-size: fit-content;[^}]*max-width: 100%;/,
  )
  assert.match(status, /\[data-ui="tag-remove"\] \{[^}]*flex: none;/)
  const feedback = sheet('primitives/feedback/styles.css')
  assert.match(feedback, /container: faifo-notice \/ inline-size;/)
  assert.match(feedback, /\[data-ui="notice-copy"\] \{[^}]*flex: 1 1 0%;/)
  assert.match(feedback, /@container faifo-notice[^}]*\[data-ui="notice-actions"\][^}]*flex-basis: 100%;/)
  // In a multi-column description list a two-line value must not push its neighbour's value down.
  assert.match(sheet('record/display/styles.css'), /\[data-ui="key-value"\] \{[^}]*align-content: start;/)
  const progress = sheet('primitives/progress/styles.css')
  assert.match(progress, /\[data-ui="progress-value"\] \{[^}]*flex: none;/)
})

test('a disabled control stays visible on every dark surface', () => {
  const tokens = sheet('foundations/tokens.css')
  const ref = (name: string) => tokens.match(new RegExp(`--faifo-ref-${name}:\\s*([^;]+);`))?.[1] ?? ''
  const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16))
  assert.match(
    tokens,
    /--faifo-interactive-disabled: light-dark\(#[0-9a-f]{6}, var\(--faifo-ref-control-disabled\)\);/,
  )
  // A veil, not a step of the ladder: an opaque fill can only stand off one surface at a time.
  const veil = ref('control-disabled').match(/^rgb\(255 255 255 \/ ([\d.]+)%\)$/)
  assert.ok(veil, 'the dark disabled fill is a white veil')
  const alpha = Number(veil[1]) / 100
  for (const surface of ['bg-app', 'bg-sidebar', 'surface-0', 'surface-1', 'surface-2']) {
    const under = rgb(ref(surface))
    const lift = under.map((channel) => (255 - channel) * alpha)
    assert.ok(Math.min(...lift) >= 12, `disabled fill is ${Math.min(...lift).toFixed(1)} above ${surface}`)
  }
  // The canvas, a panel and a field are each a clear step apart.
  const green = (value: string) => rgb(value)[1]!
  const field = tokens.match(/--faifo-input-bg: light-dark\(#[0-9a-f]{6}, (#[0-9a-f]{6})\);/)?.[1] ?? ''
  assert.ok(green(ref('surface-1')) - green(ref('bg-app')) >= 7)
  assert.ok(green(field) - green(ref('surface-1')) >= 7)
})

test('elevation picks its colour per scheme and controls keep their state edges', () => {
  const tokens = sheet('foundations/tokens.css')
  for (const step of ['xs', 'sm', 'md', 'popover', 'dialog', 'control']) {
    const value = tokens.match(new RegExp(`--faifo-shadow-${step}:([^;]+);`))?.[1] ?? ''
    assert.match(value, /light-dark\(/, `--faifo-shadow-${step} is scheme-aware`)
    // One colour for both schemes is the black slab this scale replaced.
    assert.doesNotMatch(value.replace(/light-dark\((?:[^()]|\([^()]*\))*\)/g, ''), /rgb\(/)
  }
  assert.match(sheet('patterns/modal-sheet/styles.css'), /box-shadow: var\(--faifo-shadow-dialog\);/)
  assert.match(sheet('interactions/dialog/styles.css'), /box-shadow: var\(--faifo-shadow-dialog\);/)

  const actions = sheet('primitives/actions/styles.css')
  // A filled status action has no rim of another colour, at rest or under the pointer.
  for (const tone of ['danger', 'positive']) {
    const filled = `\\[data-variant="primary"\\]\\[data-tone="${tone}"\\]`
    assert.match(
      actions,
      new RegExp(`${filled}:not\\(:disabled\\) \\{\\s*--faifo-action-stroke: var\\(--faifo-${tone}\\);`),
    )
    for (const state of ['hover', 'active'])
      assert.match(
        actions,
        new RegExp(
          `${filled}:${state}:not\\(:disabled\\) \\{\\s*--faifo-action-stroke: [^;]+;\\s*background: `,
        ),
      )
  }
  // Pressed and unavailable actions are flat; a chromeless one never had depth.
  for (const state of [':active:not\\(:disabled\\)', ':disabled', '\\[data-variant="tertiary"\\]'])
    assert.match(
      actions,
      new RegExp(`\\[data-ui="action"\\]${state} \\{[^}]*--faifo-action-depth: 0 0 transparent;`),
    )
  assert.doesNotMatch(actions, /transition:[^;]*border-color/)

  const field = sheet('primitives/field/styles.css')
  // The focused frame reads the field's own stroke and halo, so an invalid field stays red.
  assert.match(
    field,
    /\[data-ui="field-control"\]:focus-visible \{[^}]*inset 0 0 0 1px var\(--faifo-field-stroke\),\s*var\(--faifo-field-ring, var\(--faifo-input-ring\)\);/,
  )
  assert.match(
    field,
    /\[data-ui="field-input"\]:focus-within \{[^}]*inset 0 0 0 1px var\(--faifo-field-stroke\),\s*var\(--faifo-field-ring, var\(--faifo-input-ring\)\);/,
  )
  assert.equal([...field.matchAll(/--faifo-field-ring: var\(--faifo-focus-ring-danger\);/g)].length, 2)
  assert.match(
    field,
    /input\[type="checkbox"\]\[data-ui="field-control"\]:focus-visible \{\s*outline: 2px solid var\(--faifo-color-focus\);/,
  )

  // Forced colours drop box shadows: the strokes and focus they draw come back as outlines.
  for (const css of [actions, field]) {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))
    assert.match(forced, /outline: 1px solid (?:ButtonBorder|FieldText);/)
    assert.match(forced, /focus-(?:visible|within)[^{]*\{\s*outline: 2px solid Highlight;/)
  }
})

test('a notice action shares the first line of copy and a fixed header keeps its identity inside', () => {
  const feedback = sheet('primitives/feedback/styles.css')
  assert.match(
    feedback,
    /\[data-ui="notice-actions"\] \{[^}]*height: var\(--faifo-line-sm\);[^}]*align-items: center;/,
  )
  assert.match(feedback, /@container faifo-notice[^}]*\[data-ui="notice-actions"\][^}]*height: auto;/)
  assert.match(
    sheet('layouts/app-navigation/styles.css'),
    /\[data-has-tools="true"\]\s+:is\(\[data-ui="navigation-identity"\], \[data-ui="navigation-context"\]\) \{[^}]*white-space: nowrap;/,
  )
})
