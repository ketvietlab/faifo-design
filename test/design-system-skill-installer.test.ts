import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type TestContext, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const installer = fileURLToPath(new URL('../skills/faifo-design/bin/install.mjs', import.meta.url))

const install = (directory: string) =>
  spawnSync(process.execPath, [installer, '--dir', directory], { encoding: 'utf8' })

/** An installation whose marker also owns a file the current payload no longer has. */
function earlierInstall(t: TestContext) {
  const directory = mkdtempSync(join(tmpdir(), 'faifo-skill-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  assert.equal(install(directory).status, 0)
  const skill = join(directory, 'faifo-design')
  const retired = join(skill, 'references/retired.md')
  writeFileSync(retired, 'retired guide\n')
  const marker = join(skill, '.faifo-skill.json')
  const recorded = JSON.parse(readFileSync(marker, 'utf8'))
  recorded.files['references/retired.md'] = createHash('sha256').update('retired guide\n').digest('hex')
  writeFileSync(marker, JSON.stringify(recorded))
  return { directory, retired, skill }
}

test('an upgrade removes a guide that is no longer shipped', (t) => {
  const { directory, retired, skill } = earlierInstall(t)
  writeFileSync(join(skill, 'own-notes.md'), 'mine\n')
  const result = install(directory)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(existsSync(retired), false)
  assert.equal(existsSync(join(skill, 'own-notes.md')), true)
  assert.equal(existsSync(join(skill, 'references/own-ui-kit.md')), true)
})

test('an upgrade keeps an edited guide that is no longer shipped until forced', (t) => {
  const { directory, retired } = earlierInstall(t)
  writeFileSync(retired, 'edited\n')
  assert.notEqual(install(directory).status, 0)
  assert.equal(readFileSync(retired, 'utf8'), 'edited\n')
})
