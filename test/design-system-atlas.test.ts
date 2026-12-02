import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { componentRegistry } from '../packages/faifo-design/src/catalogue/registry.ts'
import { materializeAtlasDesignSystem } from '../packages/faifo-design/src/atlas-cli.ts'

test('design system: KetAtlas materialization is complete and reproducible', () => {
  const directory = mkdtempSync(join(tmpdir(), 'faifo-design-atlas-'))
  try {
    writeFileSync(
      join(directory, 'atlas.json'),
      `${JSON.stringify({ version: 1, name: 'Design-system fixture', screens: [] }, null, 2)}\n`,
    )

    materializeAtlasDesignSystem(directory)
    materializeAtlasDesignSystem(directory, 'check')

    const css = readFileSync(join(directory, 'assets/faifo-design.css'), 'utf8')
    const contracts = readFileSync(join(directory, 'assets/faifo-design-contracts.js'), 'utf8')
    const runtime = readFileSync(join(directory, 'assets/faifo-design-runtime.js'), 'utf8')
    const lock = JSON.parse(readFileSync(join(directory, 'design-system.lock.json'), 'utf8')) as {
      schemaVersion: string
      adapterSchemaVersion: string
      adapter: string
      registeredComponents: number
      files: Array<{ path: string; sha256: string }>
    }

    assert.match(css, /data-ui="action"/u)
    assert.doesNotMatch(css, /^@import\s+["']/mu)
    assert.match(contracts, /window\["ATLAS_DESIGN_SYSTEM"\]\["templates"\]/u)
    assert.match(runtime, /window\["ATLAS_DESIGN_SYSTEM"\]\["attach"\] = attachDesignSystemInteractions/u)
    assert.match(contracts, /__ATLAS_SLOT_TITLE__/u)
    assert.doesNotMatch(runtime, /\bexport\s/u)
    assert.doesNotMatch(runtime, /^import\s/mu)
    assert.doesNotThrow(
      () => new Script(runtime),
      'calendar runtime remains a valid standalone classic script',
    )
    assert.match(runtime, /const attachDatePickers/)
    assert.match(runtime, /const attachPrimitives/)
    assert.match(runtime, /const attachApplyOnInput/)
    assert.match(runtime, /const attachFieldDependencies/)
    assert.match(runtime, /const cleanupApplyOnInput = attachApplyOnInput\(document\)/)
    assert.match(runtime, /const cleanupPrimitives = attachPrimitives\(root\)/)
    for (const contract of ['list', 'record', 'record-solo', 'flow', 'canvas', 'shell', 'section', 'metric'])
      assert.match(contracts, new RegExp(`"${contract}"`, 'u'))
    assert.equal(lock.schemaVersion, 'ketatlas.design-system-lock.v1')
    assert.equal(lock.adapterSchemaVersion, 'ketatlas.design-system-adapter.v1')
    assert.equal(lock.adapter, 'faifo-design')
    assert.equal(lock.registeredComponents, componentRegistry.length)
    assert.deepEqual(
      lock.files.map((file) => file.path),
      [
        'assets/faifo-design.css',
        'assets/faifo-design-contracts.js',
        'assets/faifo-design-runtime.js',
      ],
    )

    writeFileSync(join(directory, 'assets/faifo-design.css'), `${css}/* stale */\n`)
    assert.throws(
      () => materializeAtlasDesignSystem(directory, 'check'),
      /KetAtlas design-system materialization is stale/u,
    )
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
