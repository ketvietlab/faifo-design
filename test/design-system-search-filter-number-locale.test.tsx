import assert from 'node:assert/strict'
import { type TestContext, test } from 'node:test'
import { setImmediate as settle } from 'node:timers/promises'
import { domHost, mount } from '@faifoapp/ketjs-view'
import { createSearchFilterView, searchFilterRuleLabel } from 'faifo-design'
import type { SearchFilterApplyInput, SearchFilterConfig } from 'faifo-design'
import { searchFilterDemoConfig } from '../packages/faifo-design/src/interactions/search-filter/demo.ts'
import { openPage } from './helpers/browser.ts'

// A server cannot tell whether "850.125" is a grouped Vietnamese number or a plain decimal, so the bar
// reads what the reader types in the reader's language and sends only plain decimals.

const { manager: _manager, ...demo } = searchFilterDemoConfig
const base: SearchFilterConfig = { ...demo, facets: [], filters: [], groupBy: [], favorites: [] }

const bar = (t: TestContext, given: Partial<SearchFilterConfig> = {}) => {
  const page = openPage()
  const asked: SearchFilterApplyInput[] = []
  const view = createSearchFilterView(
    { id: 'orders', config: { ...base, ...given } },
    {
      apply: async (input) => {
        asked.push(input)
      },
    },
  )
  const host = page.document.createElement('div')
  page.document.body.append(host)
  const lifetime = new AbortController()
  const shown = mount(domHost(page.document), host as never, view.view)
  view.mount?.({ root: host as never, lifetime: lifetime.signal })
  t.after(() => {
    lifetime.abort()
    shown.dispose()
    view.dispose?.()
    page.restore()
  })
  const row = () => host.querySelector('[data-ui="custom-filter-row"]')!
  const choose = (index: number, value: string) => {
    const select = row().querySelectorAll('select')[index]!
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  }
  const inputs = () => [...row().querySelectorAll('input')]
  const add = () => host.querySelector<HTMLButtonElement>('[data-ui="custom-filter-add"]')!
  return {
    asked,
    host,
    inputs,
    add,
    rule: (operator: string) => {
      choose(0, 'total')
      choose(1, operator)
    },
    operator: (operator: string) => choose(1, operator),
    type: (text: string, index = 0) => {
      const input = inputs()[index]!
      input.value = text
      input.dispatchEvent(new Event('input', { bubbles: true }))
    },
    leave: (index = 0) => inputs()[index]!.dispatchEvent(new Event('change', { bubbles: true })),
    search: (text: string) => {
      const field = host.querySelector<HTMLInputElement>('[data-ui="search-filter-input"]')!
      field.value = text
      field.dispatchEvent(new Event('input', { bubbles: true }))
    },
    suggestions: () => [...host.querySelectorAll<HTMLElement>('[data-ui="search-filter-suggestion"]')],
    chips: () =>
      [...host.querySelectorAll('[data-ui="search-filter-facet"] > span')].map((chip) =>
        chip.textContent?.trim(),
      ),
    errors: () =>
      [...host.querySelectorAll('[data-ui="field-error"]')].map((node) => node.textContent?.trim()),
  }
}

const sent = (input: SearchFilterApplyInput | undefined) =>
  input?.customFilters.map((rule) => [rule.operator, rule.value])

const typed = [
  ['vi', '850.000', '850000', '850.000'],
  ['vi', '28.600,5', '28600.5', '28.600,5'],
  ['vi', '-1.234,5', '-1234.5', '-1.234,5'],
  ['en', '850,000', '850000', '850,000'],
  ['en', '28,600.5', '28600.5', '28,600.5'],
  ['en', '-1,234.5', '-1234.5', '-1,234.5'],
] as const

for (const operator of ['equals', 'notEquals', 'gt', 'gte', 'lt', 'lte'])
  test(`a localized number is sent as a plain decimal: ${operator}`, async (t) => {
    for (const [numberLocale, text, value, shown] of typed)
      await t.test(`${numberLocale} ${text}`, async (inner) => {
        const page = bar(inner, { numberLocale })
        page.rule(operator)
        page.type(text)
        assert.equal(page.add().disabled, false)
        page.add().click()
        await settle()
        assert.deepEqual(sent(page.asked[0]), [[operator, value]])
        assert.match(page.chips()[0]!, new RegExp(`: ${shown.replaceAll('.', '\\.')}$`, 'u'))
      })
  })

test('both ends of a range are read in the language', async (t) => {
  const page = bar(t, { numberLocale: 'vi' })
  page.rule('between')
  page.type('-1.500,5')
  assert.equal(page.add().disabled, true, 'the end is still empty')
  page.type('850.000', 1)
  page.add().click()
  await settle()
  assert.deepEqual(sent(page.asked[0]), [['between', '-1500.5,850000']])
  // A comma would read as part of the numbers.
  assert.deepEqual(page.chips(), ['Total is between: -1.500,5; 850.000'])
})

test('the localized field is a named text field with a decimal keyboard and regroups when left', (t) => {
  const page = bar(t, { numberLocale: 'vi' })
  page.rule('between')
  assert.deepEqual(
    page
      .inputs()
      .map((input) => [
        input.getAttribute('type'),
        input.getAttribute('inputmode'),
        input.getAttribute('aria-label'),
      ]),
    [
      ['text', 'decimal', 'From'],
      ['text', 'decimal', 'To'],
    ],
  )
  page.type('850000')
  page.leave()
  assert.equal(page.inputs()[0]!.value, '850.000')
})

test('text that is no number says why, stays as typed and adds nothing', async (t) => {
  const labels = { ...base.labels, customFilterNumberError: 'Nhập một số' }
  const page = bar(t, { numberLocale: 'vi', labels })
  page.rule('between')
  page.type('850.000')
  page.type('12 cái', 1)
  assert.equal(page.add().disabled, true)
  assert.deepEqual(page.errors(), [], 'nothing is said while the reader types')
  page.leave(1)
  assert.deepEqual(page.errors(), ['Nhập một số'])
  const [from, to] = page.inputs()
  assert.equal(to!.value, '12 cái')
  assert.equal(from!.getAttribute('aria-invalid'), null)
  assert.equal(to!.getAttribute('aria-invalid'), 'true')
  assert.equal(
    page.host.querySelector(`#${to!.getAttribute('aria-describedby')}`)?.textContent?.trim(),
    'Nhập một số',
  )
  page.add().click()
  await settle()
  assert.equal(page.asked.length, 0)
  page.type('12', 1)
  assert.deepEqual(page.errors(), [])
  assert.equal(page.inputs()[1]!.getAttribute('aria-describedby'), null)
  assert.equal(page.add().disabled, false)
})

test('another comparison starts with an empty field and no error', (t) => {
  const page = bar(t, { numberLocale: 'vi' })
  page.rule('gt')
  page.type('abc')
  page.leave()
  assert.deepEqual(page.errors(), ['Enter a number'])
  page.operator('lt')
  assert.deepEqual(page.errors(), [])
  assert.equal(page.inputs()[0]!.value, '')
})

test('rules already in force show in the language and keep their stored value', async (t) => {
  const rules = [
    { id: 'a', field: 'total', operator: 'gte' as const, value: '850.5', label: 'Total' },
    { id: 'b', field: 'total', operator: 'between' as const, value: '850.125,28600.5', label: 'Total' },
    { id: 'c', field: 'reference', operator: 'equals' as const, value: '1000.5', label: 'Reference' },
    { id: 'd', field: 'total', operator: 'lt' as const, value: '9000', label: 'Under nine thousand' },
  ]
  const page = bar(t, {
    numberLocale: 'vi',
    customFilters: rules,
    facets: [
      { id: 'a', type: 'filter', label: 'Total is greater than or equal to: 850.5' },
      { id: 'b', type: 'filter', label: 'Total is between: 850.125, 28600.5' },
      { id: 'c', type: 'filter', label: 'Reference is: 1000.5' },
      { id: 'd', type: 'filter', label: 'Under nine thousand' },
    ],
  })
  assert.deepEqual(page.chips(), [
    'Total is greater than or equal to: 850,5',
    'Total is between: 850,125; 28.600,5',
    'Reference is: 1000.5',
    'Under nine thousand',
  ])
  page.rule('equals')
  page.type('850.125')
  page.add().click()
  await settle()
  assert.deepEqual(sent(page.asked[0]), [
    ['gte', '850.5'],
    ['between', '850.125,28600.5'],
    ['equals', '1000.5'],
    ['lt', '9000'],
    ['equals', '850125'],
  ])
})

// "850.125" and "850,125" are the same stored 850125, so a label kept from another language misleads.
const vietnamese: Partial<SearchFilterConfig> = {
  numberLocale: 'vi',
  customFilterFields: base.customFilterFields.map((field) =>
    field.value === 'total' ? { ...field, label: 'Tổng tiền' } : field,
  ),
  labels: { ...base.labels, operatorLabels: { equals: 'bằng', between: 'trong khoảng' } },
}

for (const [name, first, second, chips] of [
  [
    'vi to en',
    vietnamese,
    { numberLocale: 'en' },
    ['Total is: 850,125', 'Total is between: -1,500.5; 9,000'],
  ],
  [
    'en to vi',
    { numberLocale: 'en' },
    vietnamese,
    ['Tổng tiền bằng: 850.125', 'Tổng tiền trong khoảng: -1.500,5; 9.000'],
  ],
  ['vi to plain', vietnamese, {}, ['Total is: 850125', 'Total is between: -1500.5, 9000']],
] as const)
  test(`a saved search opened in another language is worded in it: ${name}`, async (t) => {
    const saved = bar(t, first)
    const write = (text: string) =>
      first.numberLocale === 'vi' ? text : text.replace(/[.,]/gu, (mark) => (mark === '.' ? ',' : '.'))
    saved.rule('equals')
    saved.type(write('850.125'))
    saved.add().click()
    await settle()
    saved.rule('between')
    saved.type(write('-1.500,5'))
    saved.type(write('9.000'), 1)
    saved.add().click()
    await settle()
    const state = JSON.parse(JSON.stringify(saved.asked.at(-1))) as SearchFilterApplyInput
    const customFilters = state.customFilters.map((rule) => ({ ...rule, label: '' }))
    const opened = bar(t, { ...second, facets: state.facets, customFilters })
    assert.deepEqual(opened.chips(), chips)
    assert.deepEqual(
      [...opened.host.querySelectorAll('[data-ui="search-filter-facet-remove"]')].map((button) =>
        button.getAttribute('aria-label'),
      ),
      chips.map((chip) => `${base.labels.clear}: ${chip}`),
    )
    opened.rule('isSet')
    opened.add().click()
    await settle()
    assert.deepEqual(sent(opened.asked[0]), [
      ['equals', '850125'],
      ['between', '-1500.5,9000'],
      ['isSet', ''],
    ])
  })

test('a facet stored without its locale is regrouped, and a label the screen worded stays', (t) => {
  const facets = [
    { id: 'a', type: 'filter' as const, label: 'Total is: 850.125' },
    { id: 'b', type: 'filter' as const, label: 'Big orders: 850.125' },
    { id: 'c', type: 'filter' as const, label: 'Total is: 850.125 VND' },
    { id: 'd', type: 'filter' as const, label: 'Big orders', numberLocale: 'vi' },
  ]
  const page = bar(t, {
    numberLocale: 'en',
    facets,
    customFilters: facets.map(({ id, label }) => ({
      id,
      label,
      field: 'total',
      operator: 'equals' as const,
      value: '850125',
    })),
  })
  assert.deepEqual(page.chips(), [
    'Total is: 850,125',
    'Big orders: 850.125',
    'Total is: 850.125 VND',
    'Big orders',
  ])
})

test('a number typed in the search field is offered and sent in the language', async (t) => {
  const page = bar(t, { numberLocale: 'vi' })
  page.search('12 cái')
  assert.equal(page.suggestions().length, 2, 'the plain search and the text field')
  page.search('28.600,5')
  const total = page.suggestions().find((item) => item.textContent?.includes('Total'))
  assert.ok(total)
  total.click()
  await settle()
  assert.deepEqual(sent(page.asked[0]), [['equals', '28600.5']])
  assert.deepEqual(page.chips(), ['Total is: 28.600,5'])
})

test('without a number locale the field, the rule and the chip are as before', async (t) => {
  const page = bar(t)
  page.search('28.600')
  assert.equal(page.suggestions().length, 2)
  page.rule('equals')
  assert.equal(page.inputs()[0]!.getAttribute('type'), 'number')
  assert.equal(page.inputs()[0]!.getAttribute('step'), 'any')
  assert.equal(page.inputs()[0]!.getAttribute('inputmode'), null)
  page.type('28600.5')
  page.add().click()
  await settle()
  assert.deepEqual(sent(page.asked[0]), [['equals', '28600.5']])
  assert.deepEqual(page.chips(), ['Total is: 28600.5'])
})

test('a server writes the same label with numberLocale', () => {
  const label = (value: unknown, operator: 'gt' | 'between' = 'gt') =>
    searchFilterRuleLabel({ fieldLabel: 'Total', operator, value, numberLocale: 'vi' })
  assert.equal(label(28600.5), 'Total is greater than: 28.600,5')
  assert.equal(label(['850.5', '-9000'], 'between'), 'Total is between: 850,5; -9.000')
})
