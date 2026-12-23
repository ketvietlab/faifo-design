import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
/** @param {string} path */
const read = (path) => readFileSync(join(root, path), 'utf8')
/** @param {string} path */
const json = (path) => JSON.parse(read(path))
/** @param {unknown} condition @param {string} message */
const assert = (condition, message) => {
  if (!condition) throw new Error(`Design-system release audit failed: ${message}`)
}

/** @typedef {{ scope: string, kind: string, name: string, specimen: string, tests: string }} InventoryRow */

const policy = json('packages/faifo-design/src/catalogue/inventory-policy.json')
/** @type {{ summary: { plannedComponents: number, typeGaps: number }, rows: InventoryRow[] }} */
const inventory = json('packages/faifo-design/src/catalogue/inventory.generated.json')
const registry = read('packages/faifo-design/src/catalogue/registry.ts')
const designPackage = json('packages/faifo-design/package.json')

assert(policy.plannedComponents.length === 0, 'planned component catalogue is not empty')
assert(inventory.summary.plannedComponents === 0, 'generated inventory is stale or still has planned work')
const changelog = read('packages/faifo-design/CHANGELOG.md')
const released = [...changelog.matchAll(/^## (.+)$/gmu)].map((match) => match[1])
assert(
  released.filter((heading) => heading === 'Unreleased').length <= 1,
  'the changelog has more than one Unreleased heading',
)
assert(
  released.includes(designPackage.version) || released.includes('Unreleased'),
  `the changelog has no entry for ${designPackage.version}`,
)

const deprecated = ['FormPage', 'DashboardPage', 'BoardPage']
for (const name of deprecated) {
  assert(
    new RegExp(`entry\\(\\s*'${name}'[\\s\\S]*?'deprecated'`, 'u').test(registry),
    `${name} is not registered as deprecated`,
  )
}
assert(
  read('packages/faifo-design/src/patterns/form-page/index.tsx').includes('@deprecated Use RecordPage'),
  'FormPage has no source deprecation notice',
)
assert(
  read('packages/faifo-design/src/patterns/dashboard-page/index.tsx').includes('@deprecated'),
  'DashboardPage has no source deprecation notice',
)
assert(
  read('packages/faifo-design/src/patterns/board-page/index.tsx').includes('@deprecated'),
  'BoardPage has no source deprecation notice',
)

const registeredNames = [...registry.matchAll(/entry\(\s*'([^']+)'/gu)].map((match) => match[1])
assert(
  registeredNames.length === 166,
  `component registry has ${registeredNames.length} entries, expected 166`,
)
for (const name of registeredNames) {
  const row = inventory.rows.find(
    (candidate) => candidate.scope === 'public' && candidate.kind === 'runtime' && candidate.name === name,
  )
  if (!row)
    throw new Error(
      `Design-system release audit failed: ${name} is registered but absent from the public runtime inventory`,
    )
  assert(row.specimen === 'present', `${name} has no catalogue specimen`)
  assert(row.tests === 'present', `${name} has no test evidence`)
}

const infrastructureAllowlist = new Set([
  'BULK_CLEAR_COMMAND',
  'HOOKS',
  'FAIFO_GRID_NO_CHANGES',
  'OWNERS',
  'attachClientModalInteractions',
  'attachDesignSystemInteractions',
  'attachPeekInteractions',
  'clearFieldError',
  'comboboxParts',
  'configureMermaidLoader',
  'fieldParts',
  'formatLocaleNumber',
  'gridParts',
  'invalidFields',
  'initials',
  'numberControlValue',
  'parseLocaleNumber',
  'readRowAnchor',
  'rememberRowAnchor',
  'restoreRowAnchor',
  'showFieldError',
  'tableRowParts',
  'takeRowAnchor',
  'withQueryState',
  'registerIcons',
])
const runtimeGaps = inventory.rows.filter(
  (row) =>
    row.scope === 'public' && row.kind === 'runtime' && (row.specimen === 'gap' || row.tests === 'gap'),
)
assert(
  runtimeGaps.every((row) => infrastructureAllowlist.has(row.name)),
  `unclassified runtime evidence gaps: ${runtimeGaps
    .filter((row) => !infrastructureAllowlist.has(row.name))
    .map((row) => row.name)
    .join(', ')}`,
)
assert(
  [...infrastructureAllowlist].every((name) => runtimeGaps.some((row) => row.name === name)),
  'runtime infrastructure allowlist is stale',
)

process.stdout.write(
  `Design-system release gate passed: ${designPackage.version}, ${registeredNames.length} registered components with specimens and tests, ${inventory.summary.typeGaps} type-evidence gaps reported.\n`,
)
