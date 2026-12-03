import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { JSDOM, VirtualConsole } from 'jsdom'
import { extractCss } from '../packages/faifo-design/src/api/extract.ts'
import { start, stop } from '../packages/faifo-design/src/api/runtime.ts'

const markup =
  '<main><div class="grid md:p-4 p-[13px] hover:bg-[#0a0] md:grid-cols-[1fr_2fr] p-[13px]"></div></main>'
const flush = () => new Promise<void>((resolve) => queueMicrotask(resolve))

test('the browser and Node generate the same CSS and track new, unique utilities', async () => {
  const dom = new JSDOM(markup, { virtualConsole: new VirtualConsole() })
  const document = dom.window.document
  const root = document.querySelector('main')
  assert.ok(root)

  try {
    start({ root, nonce: 'test-nonce' })
    const style = document.head.querySelector('style')
    assert.ok(style)
    assert.equal(style.nonce, 'test-nonce')
    assert.equal(style.textContent, extractCss(markup))
    assert.match(style.textContent, /@layer faifo\.api/)
    assert.match(style.textContent, /padding:13px;/)
    assert.match(style.textContent, /\\:bg-\\\[\\#0a0\\\]:hover/)
    assert.match(style.textContent, /@media [^{]+\{[^\n]+grid-template-columns:1fr 2fr;/)
    assert.equal(style.textContent.match(/padding:13px;/g)?.length, 1)
    assert.doesNotMatch(style.textContent, /display:grid|var\(--faifo-space-4\)/)
    assert.equal(extractCss('<section class="grid md:p-4"></section>'), '')
    assert.match(extractCss('<section class="md:hover:p-4"></section>'), /padding:var\(/)

    root.firstElementChild?.classList.add('p-(--x)')
    root.insertAdjacentHTML('beforeend', '<section><i class="bg-[#0a0] p-[13px]"></i></section>')
    document.body.insertAdjacentHTML('beforeend', '<aside class="p-[99px]"></aside>')
    const removed = document.createElement('div')
    removed.className = 'p-[98px]'
    root.append(removed)
    removed.remove()
    await flush()
    assert.equal(style.textContent, extractCss(root.outerHTML))
    assert.match(style.textContent, /padding:var\(--x\);/)
    assert.doesNotMatch(style.textContent, /98px|99px/)
    assert.equal(document.head.querySelectorAll('style').length, 1)

    root.querySelector('section')?.remove()
    await flush()
    assert.match(style.textContent, /background-color:#0a0;/)
    start({ root })
    assert.equal(document.head.querySelectorAll('style').length, 1)
    assert.ok(!style.isConnected)
    stop()
    root.classList.add('p-[101px]')
    await flush()
    assert.equal(document.head.querySelectorAll('style').length, 0)
  } finally {
    stop()
    dom.window.close()
  }
})

test('extractCss reads encoded HTML class values and static source literals', () => {
  const html = '<span class=p-[13px]></span><a class="hover&#58;bg-[#0a0]"></a>'
  const jsx = 'const view = <a className={active ? "hover:bg-[#0a0]" : "p-[13px]"} />'
  assert.equal(extractCss(html), extractCss(jsx))
  assert.match(extractCss(html), /padding:13px;/)
  assert.match(extractCss(html), /background-color:#0a0;/)
  assert.equal(extractCss(`const nothing = \`p-[\${size}px]\``), '')
})

test('the CLI expands globs, deduplicates input, and writes CSS or help', () => {
  const directory = mkdtempSync(join(tmpdir(), 'faifo-api-'))
  const cli = fileURLToPath(new URL('../packages/faifo-design/src/api-cli.ts', import.meta.url))
  const run = (...args: string[]) =>
    execFileSync(process.execPath, [cli, ...args], { cwd: directory, encoding: 'utf8' })
  try {
    writeFileSync(join(directory, 'a.html'), markup)
    writeFileSync(join(directory, 'b.tsx'), 'const util = "p-[13px]"')
    assert.match(run('--help'), /Usage: faifo-design-api/)
    assert.equal(run('a.html'), extractCss(markup))
    run('*.{html,tsx}', 'a.html', '-o', 'output.css')
    assert.equal(readFileSync(join(directory, 'output.css'), 'utf8'), extractCss(markup))
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
