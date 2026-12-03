import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { examplePlatforms, readExample } from '../site/examples.mjs'

test('each platform scenario has a complete reader guide', () => {
  for (const platform of examplePlatforms) {
    for (const scenario of platform.scenarios) {
      const { route, guide } = scenario
      assert.ok(scenario.description?.trim(), `${route}: short description`)
      assert.ok(guide?.whatYouWillSee?.trim(), `${route}: What you will see`)
      assert.ok(guide.tryIt?.length >= 2 && guide.tryIt.length <= 4, `${route}: two to four Try it steps`)
      assert.ok(
        guide.tryIt.every((step) => step.trim()),
        `${route}: complete Try it steps`,
      )
      assert.ok(guide.components?.length, `${route}: Faifo Design components`)
      for (const { name, slug } of guide.components) {
        assert.ok(name?.trim() && /^[a-z0-9-]+$/u.test(slug), `${route}: named component with a link`)
      }
      if (scenario.id === 'islands') assert.ok(guide.explanation?.trim(), `${route}: island explanation`)
    }
  }
})

test('the source panel follows edits to browser entry and companion files', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'faifo-docs-examples-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  assert.equal(readExample('ketjs-view', 'form', root), null)

  const scenario = join(root, 'ketjs-view', 'form')
  mkdirSync(join(scenario, 'fixtures'), { recursive: true })
  const entry = join(scenario, 'entry.tsx')
  const fixture = join(scenario, 'fixtures', 'project.ts')
  writeFileSync(entry, 'console.log("before-entry")\n')
  writeFileSync(fixture, 'export const name = "before-fixture"\n')
  const before = readExample('ketjs-view', 'form', root)
  assert.ok(before)
  assert.deepEqual(
    before.files.map(({ name }) => name),
    ['entry.tsx', 'fixtures/project.ts'],
  )
  assert.match(before.files[0]?.html ?? '', /before-entry/u)
  assert.match(before.files[1]?.html ?? '', /before-fixture/u)

  writeFileSync(entry, 'console.log("after-entry")\n')
  writeFileSync(fixture, 'export const name = "after-fixture"\n')
  const after = readExample('ketjs-view', 'form', root)
  assert.ok(after)
  assert.match(after.files[0]?.html ?? '', /after-entry/u)
  assert.match(after.files[1]?.html ?? '', /after-fixture/u)
  assert.doesNotMatch(after.files.map(({ html }) => html).join(''), /before-(entry|fixture)/u)
})
