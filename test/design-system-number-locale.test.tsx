import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { renderToString } from '@faifoapp/ketjs-view'
import { MoneyField, NumberField, numberControlValue, RecordForm } from 'faifo-design'
import { componentGroups } from '../packages/faifo-design/src/catalogue/specimens.tsx'
import { auditMoneyFields } from '../packages/faifo-design/src/contract/index.ts'
import { runLayoutAudit } from '../packages/faifo-design/src/layout-audit-cli.ts'
import { attachNumberEntry } from '../packages/faifo-design/src/runtime/number-entry.js'
import { openPage } from './helpers/browser.ts'

const price = (value: string) =>
  renderToString(<MoneyField id="price" name="price" label="Price" value={value} locale="inherit" />)
const tick = () => new Promise((resolve) => setTimeout(resolve, 5))

const withPage = async (body: string, lang: string, run: (page: ReturnType<typeof openPage>) => unknown) => {
  const page = openPage(body, lang)
  const detach = attachNumberEntry(page.document)
  try {
    await run(page)
  } finally {
    detach()
    page.restore()
  }
}
const input = (page: ReturnType<typeof openPage>, id = 'price') =>
  page.document.getElementById(id) as HTMLInputElement
// jsdom builds form data without the `formdata` event a browser sends for it.
const posted = (page: ReturnType<typeof openPage>) => {
  const form = page.document.querySelector('form')!
  const formData = new FormData(form)
  form.dispatchEvent(Object.assign(new Event('formdata', { bubbles: true }), { formData }))
  return formData.get('price')
}

test('an inheriting field is served as its plain decimal, which a form sent without scripts posts', () => {
  const html = price('12500.5')
  assert.match(html, /type="text"/u)
  assert.match(html, /data-number-locale="inherit"/u)
  assert.match(html, /value="12500\.5"/u)
})

test('an inheriting field takes the locale of its form before the language of the page', async () => {
  await withPage(`<form data-number-locale="vi">${price('12500.5')}</form>`, 'en', (page) => {
    assert.equal(input(page).value, '12.500,5')
    assert.equal(posted(page), '12500.5')
  })
  await withPage(`<form lang="vi">${price('12500.5')}</form>`, 'en', (page) => {
    assert.equal(input(page).value, '12.500,5')
  })
  await withPage(`<form>${price('12500.5')}</form>`, 'en', (page) => {
    assert.equal(input(page).value, '12,500.5')
    assert.equal(posted(page), '12500.5')
  })
  await withPage(`<form id="f" data-number-locale="vi"></form>${price('7000')}`, 'en', async (page) => {
    input(page).setAttribute('form', 'f')
    input(page).dispatchEvent(new Event('focusin', { bubbles: true }))
    assert.equal(input(page).value, '7.000', 'a control outside the form element belongs to its form')
  })
})

test('a plain decimal written by the page is never read as grouping', async () => {
  // "12.500" as data is twelve and a half; typed by a Vietnamese reader it is twelve thousand five hundred.
  await withPage(`<form>${price('12.500')}</form>`, 'vi', async (page) => {
    const field = input(page)
    assert.equal(field.value, '12,500')
    assert.equal(posted(page), '12.500')
    field.value = '12.500'
    assert.equal(numberControlValue(field), '12.500', 'written by the page')
    field.dispatchEvent(new Event('focusin', { bubbles: true }))
    assert.equal(field.value, '12,500')
    field.value = '12.500'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    assert.equal(numberControlValue(field), '12500', 'typed by the reader')
    assert.equal(posted(page), '12500')
    page.document.querySelector('form')!.reset()
    await tick()
    assert.equal(field.value, '12,500', 'a reset shows the first value in the reader’s marks again')
    assert.equal(posted(page), '12.500')
  })
})

test('a reset the application cancels leaves the amount as it is', async () => {
  await withPage(`<form>${price('12500')}</form>`, 'vi', async (page) => {
    const form = page.document.querySelector('form')!
    let keep = true
    form.addEventListener('reset', (event) => {
      if (keep) event.preventDefault()
    })
    assert.equal(posted(page), '12500')
    form.reset()
    await tick()
    assert.equal(input(page).value, '12.500')
    assert.equal(posted(page), '12500')
    input(page).value = '9.800'
    input(page).dispatchEvent(new Event('input', { bubbles: true }))
    form.reset()
    await tick()
    assert.equal(posted(page), '9800', 'what the reader typed is still read as they wrote it')
    keep = false
    form.reset()
    await tick()
    assert.equal(input(page).value, '12.500')
    assert.equal(posted(page), '12500')
  })
})

test('a field added later is shown in the language of its page', async () => {
  await withPage('<form></form>', 'vi', async (page) => {
    page.document.querySelector('form')!.innerHTML = price('1800000')
    await tick()
    assert.equal(input(page).value, '1.800.000')
  })
})

test('an explicit locale wins, and a field with nothing to inherit keeps its plain decimal', async () => {
  const own = renderToString(<NumberField id="price" name="price" label="P" value="1234.5" locale="en" />)
  await withPage(`<form data-number-locale="vi">${own}</form>`, 'vi', (page) => {
    assert.equal(input(page).value, '1,234.5')
    assert.equal(posted(page), '1234.5')
  })
  await withPage(`<form>${price('1234.5')}</form>`, '', (page) => {
    assert.equal(input(page).value, '1234.5')
    assert.equal(posted(page), '1234.5')
  })
})

test('RecordForm gives its locale to the number fields that name none', () => {
  const form = (numberLocale?: string) =>
    renderToString(
      <RecordForm
        action="/save"
        submitLabel="Save"
        numberLocale={numberLocale}
        fields={[
          { id: 'a', name: 'a', label: 'A', type: 'decimal', value: '1234.5' },
          { id: 'b', name: 'b', label: 'B', type: 'number', value: '1234.5', numberLocale: 'en' },
          { id: 'c', name: 'c', label: 'C', value: '1234.5' },
        ]}
        groups={[
          {
            id: 'g',
            title: 'G',
            fields: [
              { id: 'd', name: 'd', label: 'D', type: 'number', value: '1234.5', numberLocale: 'inherit' },
            ],
          },
        ]}
      />,
    )
  const html = form('vi')
  assert.match(html, /<form[^>]*data-number-locale="vi"/u)
  assert.match(html, /id="a"[^>]*value="1\.234,5"/u)
  assert.match(html, /id="b"[^>]*value="1,234\.5"/u)
  assert.match(html, /id="c"[^>]*value="1234\.5"/u)
  assert.match(html, /id="d"[^>]*value="1\.234,5"/u)
  const before = form()
  assert.doesNotMatch(before, /<form[^>]*data-number-locale/u)
  assert.match(before, /id="a"[^>]*type="number"/u, 'without the option the native input is kept')
})

const money = (locale?: string) =>
  renderToString(<MoneyField id="price" name="price" label="Price" value="1" locale={locale} />)

test('the audit reports a money field without a locale, with its line and name', () => {
  const issues = auditMoneyFields(`<main>\n${money()}\n</main>`)
  assert.equal(issues.length, 1)
  assert.equal(issues[0]?.rule, 'money-locale')
  assert.equal(issues[0]?.control, 'price')
  assert.equal(issues[0]?.line, 2)
  assert.deepEqual(auditMoneyFields(money('vi')), [])
  assert.deepEqual(
    auditMoneyFields(renderToString(<NumberField id="n" name="n" label="N" value="1" />)),
    [],
    'a count may stay a native number',
  )
  assert.deepEqual(auditMoneyFields(`<!-- ${money()} --><script>const a = '${money()}'</script>`), [])
})

test('the audit reports an inheriting money field with nothing to inherit on a whole page', () => {
  const page = (attributes: string, form = '') =>
    `<!doctype html><html${attributes}><body><form${form}>${money('inherit')}</form></body></html>`
  assert.equal(auditMoneyFields(page('')).length, 1)
  assert.equal(auditMoneyFields(page(' lang=""')).length, 1)
  assert.deepEqual(auditMoneyFields(page(' lang="vi"')), [])
  assert.deepEqual(auditMoneyFields(page('', ' data-number-locale="vi"')), [])
  assert.deepEqual(
    auditMoneyFields(`<form>${money('inherit')}</form>`),
    [],
    'a fragment has its page elsewhere',
  )
})

test('the audit command reads rendered pages beside stylesheets', () => {
  const root = mkdtempSync(join(tmpdir(), 'faifo-money-'))
  try {
    writeFileSync(join(root, 'bad.html'), money())
    writeFileSync(join(root, 'good.html'), money('vi'))
    writeFileSync(join(root, 'a.css'), '.a { color: red }')
    const bad = runLayoutAudit(['bad.html', 'a.css'], root)
    assert.equal(bad.code, 1)
    assert.match(bad.lines.join('\n'), /bad\.html:1 {2}money-locale {2}price/u)
    assert.equal(runLayoutAudit(['good.html', 'a.css'], root).code, 0)
    writeFileSync(join(root, 'c.json'), JSON.stringify({ enforce: ['*.css'], enforceHtml: ['*.html'] }))
    assert.equal(runLayoutAudit(['--config', 'c.json'], root).code, 1)
    writeFileSync(join(root, 'c.json'), JSON.stringify({ enforce: ['*.css'], enforceHtml: ['x/*.html'] }))
    assert.match(runLayoutAudit(['--config', 'c.json'], root).lines.join('\n'), /matches no page/u)
    writeFileSync(join(root, 'c.json'), JSON.stringify({ enforce: ['*'] }))
    assert.equal(
      runLayoutAudit(['--config', 'c.json'], root).code,
      0,
      'an existing config reads the same files',
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('every money field of the catalogue has a locale', () => {
  for (const group of componentGroups)
    for (const item of group.examples)
      assert.deepEqual(auditMoneyFields(renderToString(<>{item.render()}</>)), [], `${group.id}/${item.id}`)
})
