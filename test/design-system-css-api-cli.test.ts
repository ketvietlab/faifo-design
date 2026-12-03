import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { extractCss } from '../packages/faifo-design/src/api/extract.ts'

const cli = fileURLToPath(new URL('../packages/faifo-design/src/api-cli.ts', import.meta.url))
const markup = (value: number) => `<p class="p-[${value}px]"></p>`

test('the CLI checks generated CSS without writing it', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'faifo-api-check-'))
  const run = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
  const output = join(cwd, 'output.css')
  try {
    writeFileSync(join(cwd, 'page.html'), markup(13))
    for (const flag of ['--watch', '-w', '--check']) {
      const missing = run(flag, 'page.html')
      assert.equal(missing.status, 1)
      assert.match(missing.stderr, /requires --output/)
    }
    assert.equal(run('--watch', '--check', '-o', output, 'page.html').status, 1)

    const check = () => run('--check', '-o', output, 'page.html')
    assert.equal(check().status, 1)
    assert.throws(() => statSync(output), { code: 'ENOENT' })
    writeFileSync(output, 'stale')
    const stale = check()
    assert.equal(stale.status, 1)
    assert.match(stale.stderr, /missing or stale/)
    assert.equal(readFileSync(output, 'utf8'), 'stale')
    assert.equal(run('-o', output, 'page.html').status, 0)
    assert.equal(check().status, 0)
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})

test('watch re-expands globs, debounces edits and only writes changed CSS', { timeout: 15_000 }, async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'faifo-api-watch-'))
  const output = join(cwd, 'output.css')
  const page = join(cwd, 'main.html')
  const added = join(cwd, 'nested', 'new.html')
  writeFileSync(page, markup(13))

  const child = spawn(process.execPath, [cli, '--watch', '-o', output, '**/*.{html,css}'], {
    cwd,
    stdio: ['ignore', 'ignore', 'pipe'],
  })
  const closed = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) =>
    child.once('close', (code, signal) => resolve({ code, signal })),
  )
  let log = ''
  child.stderr.on('data', (chunk: Buffer) => {
    log += chunk.toString()
  })
  const builds = () => log.match(/\d+ class(?:es)? in \d+ ms/g)?.length ?? 0
  const expectBuild = async (count: number, html: string) => {
    const deadline = Date.now() + 3_000
    while (builds() < count && Date.now() < deadline && child.exitCode === null) {
      await delay(25)
    }
    assert.equal(builds(), count, log)
    assert.equal(readFileSync(output, 'utf8'), extractCss(html))
  }

  try {
    await expectBuild(1, markup(13))
    for (let value = 14; value <= 20; value++) {
      writeFileSync(page, markup(value))
      await delay(70)
    }
    await expectBuild(2, markup(20))

    const before = statSync(output, { bigint: true })
    writeFileSync(page, `${markup(20)}\n`)
    await expectBuild(3, markup(20))
    assert.equal(statSync(output, { bigint: true }).mtimeNs, before.mtimeNs)
    assert.match(log, /\(unchanged\)/)

    mkdirSync(join(cwd, 'nested'))
    writeFileSync(added, markup(21))
    await expectBuild(4, markup(20) + markup(21))
    rmSync(page)
    await expectBuild(5, markup(21))
    rmSync(added)
    await expectBuild(6, '')
    await delay(500)
    assert.equal(builds(), 6, log)

    child.kill('SIGTERM')
    assert.deepEqual(await closed, { code: 143, signal: null })
  } finally {
    child.kill('SIGKILL')
    await closed
    rmSync(cwd, { recursive: true, force: true })
  }
})
