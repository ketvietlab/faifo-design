import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { generate as printCss, parse } from 'css-tree'
import { JSDOM, VirtualConsole } from 'jsdom'
import { extractCss } from '../packages/faifo-design/src/api/extract.ts'
import { start, stop } from '../packages/faifo-design/src/api/runtime.ts'
import { staticClasses } from '../packages/faifo-design/src/api/static-classes.ts'
import { buildDesignSystemCssApi } from '../tools/build-design-system-css-api.mjs'

const markup =
  '<main><div class="grid md:p-4 p-[13px] hover:bg-[#0a0] md:grid-cols-[1fr_2fr] p-[13px]"></div></main>'
const normalize = (css: string) => printCss(parse(css))
const cssom = (style: HTMLStyleElement) =>
  normalize(Array.from(style.sheet?.cssRules ?? [], (rule) => rule.cssText).join('\n'))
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
    assert.equal(style.textContent, extractCss(markup))
    const serverStyle = document.createElement('style')
    serverStyle.textContent = extractCss(root.outerHTML)
    document.head.append(serverStyle)
    assert.equal(cssom(style), cssom(serverStyle))
    serverStyle.remove()
    assert.match(cssom(style), /padding:var\(--x\)/)
    assert.doesNotMatch(cssom(style), /98px|99px/)
    assert.equal(document.head.querySelectorAll('style').length, 1)

    root.querySelector('section')?.remove()
    await flush()
    assert.match(cssom(style), /background-color:rgb\(0,170,0\)/)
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

test('generated stylesheets keep effect slots local even without the prebuilt stylesheet', async () => {
  const dom = new JSDOM('<main><div></div></main>', { virtualConsole: new VirtualConsole() })
  const document = dom.window.document
  const root = document.querySelector('main')
  const target = root?.firstElementChild
  assert.ok(root && target)
  const registration = /@property --faifo-api-filter-brightness[^}]*inherits:\s*false/
  try {
    start({ root })
    const style = document.head.querySelector('style')
    assert.ok(style)
    assert.equal(style.textContent, '')
    target.classList.add('brightness-75')
    await flush()
    assert.match(style.textContent, registration)
    assert.match(extractCss(root.outerHTML), registration)
    target.classList.add('backdrop-brightness-75')
    await flush()
    const expectedStyle = document.createElement('style')
    expectedStyle.textContent = extractCss(root.outerHTML)
    document.head.append(expectedStyle)
    assert.equal(cssom(style), cssom(expectedStyle))
  } finally {
    stop()
    dom.window.close()
  }
})

test('all CSS API delivery paths register non-inheriting typography slots', async (context) => {
  const markup = '<main class="hover:ordinal text-shadow-accent/50"></main>'
  const directory = mkdtempSync(join(tmpdir(), 'faifo-css-api-typography-'))
  const dom = new JSDOM(markup, { virtualConsole: new VirtualConsole() })
  const { document } = dom.window
  const root = document.querySelector('main')
  assert.ok(root)

  try {
    const path = join(directory, 'api.css')
    buildDesignSystemCssApi(path)
    start({ root })
    const stylesheets = {
      'api.css': readFileSync(path, 'utf8'),
      runtime: document.head.querySelector('style')?.textContent ?? '',
      extractCss: extractCss(markup),
    }
    for (const [name, css] of Object.entries(stylesheets)) {
      await context.test(name, () => {
        const normalized = normalize(css)
        for (const slot of [
          'num-ordinal',
          'num-slashed-zero',
          'num-figure',
          'num-spacing',
          'num-fraction',
          'text-shadow-color',
        ]) {
          const registration = `@property --faifo-api-${slot}{syntax:"*";inherits:false}`
          assert.ok(normalized.includes(registration), registration)
        }
      })
    }
  } finally {
    stop()
    dom.window.close()
    rmSync(directory, { force: true, recursive: true })
  }
})

test('layout utilities register sibling properties on first runtime use', async () => {
  const dom = new JSDOM('<main class="p-[13px]"></main>', { virtualConsole: new VirtualConsole() })
  const { document } = dom.window
  const root = document.querySelector('main')
  assert.ok(root)
  try {
    start({ root })
    const style = document.head.querySelector('style')
    assert.ok(style)
    root.classList.add('space-x-[3px]', 'hover:space-x-reverse', 'focus:container', '2xl:col-start-2')
    await flush()
    const serverStyle = document.createElement('style')
    const css = extractCss(root.outerHTML)
    serverStyle.textContent = css
    document.head.append(serverStyle)
    assert.match(css, /@property --faifo-api-space-x-reverse/)
    assert.match(css, /@media \(width > 75rem\).*max-width:var\(--faifo-container-limit-screen-xl\)/)
    assert.match(css, /@layer faifo\.api\.bp-2xl.*grid-column-start:2/)
    assert.equal(cssom(style), cssom(serverStyle))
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

test('responsive utilities cascade from the base through increasing breakpoints', () => {
  const css = extractCss('<div class="lg:p-[24px] p-[13px] md:p-[20px] sm:p-[16px]"></div>')
  assert.deepEqual(
    css
      .trim()
      .split('\n')
      .slice(1)
      .filter((line) => line.startsWith('@layer'))
      .map((line) => /padding:(\d+)px/.exec(line)?.[1]),
    ['13', '16', '20', '24'],
  )
  assert.match(
    css,
    /faifo\.api\.base,faifo\.api\.viewport-max,faifo\.api\.sm,faifo\.api\.md,faifo\.api\.lg,faifo\.api\.xl,faifo\.api\.bp-2xl,faifo\.api\.viewport-min,faifo\.api\.container-max,faifo\.api\.container-min,faifo\.api\.condition,faifo\.api\.state,/,
  )
})

test('matching states override plain responsive utilities and retain their own breakpoint order', () => {
  const css = extractCss(
    '<div class="md:p-[20px] hover:p-[15px] md:hover:p-[25px] lg:hover:p-[35px] sm:focus-visible:p-[18px]"></div>',
  )
  const [order, ...rules] = css.trim().split('\n')
  assert.match(
    order,
    /faifo\.api\.md,faifo\.api\.lg,faifo\.api\.xl,faifo\.api\.bp-2xl,faifo\.api\.viewport-min,faifo\.api\.container-max,faifo\.api\.container-min,faifo\.api\.condition,faifo\.api\.state,/,
  )
  assert.match(
    order,
    /faifo\.api\.state,faifo\.api\.state-viewport-max,faifo\.api\.state-sm,faifo\.api\.state-md,faifo\.api\.state-lg/,
  )
  assert.deepEqual(
    rules
      .filter((rule) => rule.startsWith('@layer'))
      .map((rule) => /^@layer faifo\.api\.([\w-]+).*padding:(\d+)px/.exec(rule)?.slice(1)),
    [
      ['md', '20'],
      ['state', '15'],
      ['state-sm', '18'],
      ['state-md', '25'],
      ['state-lg', '35'],
    ],
  )
})

test('rendered HTML extracts class attributes and ignores text, other attributes, and raw content', () => {
  const html = `<!doctype html>
    <!-- <span class="p-[1px]"> -->
    <p title=' class="p-[2px]"' CLASS="p-[13px]">Use "p-[7px]".</p>
    <script>let example = '<div class="p-[8px]">';</script>
    <textarea><div class="p-[9px]"></textarea>`
  assert.equal(extractCss(html), extractCss('<p class="p-[13px]"></p>'))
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

test('new syntax shares its ordered stylesheet across runtime, extraction and prebuilding', () => {
  const markup =
    '<section class="@container/card w-1/2"><div class="2xl:p-2 max-xl:p-[1px] max-lg:p-[2px] md:max-lg:p-[3px] min-[900px]:p-[4px] @max-lg/card:p-[5px] @sm/card:p-[6px] @md/card:p-[7px] @md/card:hover:p-[8px] bg-surface/50 [&amp;>*]:p-2 text-sm/6"></div></section>'
  const dom = new JSDOM(markup, { virtualConsole: new VirtualConsole() })
  const root = dom.window.document.querySelector('section')
  assert.ok(root)
  const temporary = mkdtempSync(join(tmpdir(), 'faifo-css-api-syntax-'))
  const output = join(temporary, 'api.css')
  try {
    start({ root })
    const extracted = extractCss(markup)
    assert.equal(root.ownerDocument.head.querySelector('style')?.textContent, extracted)

    const tokens = [...root.classList, ...(root.firstElementChild?.classList ?? [])]
    const dynamic = tokens.filter((token) => !staticClasses.has(token))
    buildDesignSystemCssApi(output, dynamic)
    const prebuilt = readFileSync(output, 'utf8')
    assert.equal(prebuilt.slice(prebuilt.indexOf('\n') + 1), extracted)

    buildDesignSystemCssApi(output, tokens)
    const combined = readFileSync(output, 'utf8')
    assert.match(combined, /\.w-1\\\/2\{width:calc\(1 \/ 2 \* 100%\);\}/)
    assert.match(combined, /@layer faifo\.api\.bp-2xl\{@media \(min-width: 96rem\)/)
    assert.match(extracted, /width:calc\(1 \/ 2 \* 100%\)/)
    assert.match(extracted, /min-width: 96rem/)

    const paddingOrder = Array.from(extracted.matchAll(/padding:(\d+)px;/g), ([, size]) => Number(size))
    assert.deepEqual(paddingOrder, [1, 2, 3, 4, 5, 6, 7, 8])
    assert.equal(
      extractCss(
        markup.replace(/@sm\/card:p-\[6px\] @md\/card:p-\[7px\]/, '@md/card:p-[7px] @sm/card:p-[6px]'),
      ),
      extracted,
    )
  } finally {
    stop()
    dom.window.close()
    rmSync(temporary, { recursive: true, force: true })
  }
})
