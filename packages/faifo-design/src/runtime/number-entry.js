// A number field with a `locale` (NumberField or MoneyField) is typed and read the way its language
// writes numbers: "28.600" is twenty-eight thousand six hundred in Vietnamese. The browser's number
// input reads "." as a decimal point whatever the language and shows no grouping, so these fields are
// text inputs. This runtime regroups a value when the reader leaves the field and puts the plain
// decimal ("28600") into the form data, which is what the server reads.

const FIELD = 'input[data-number-locale]'
const INHERIT = 'inherit'
const INHERITING = `input[data-number-locale="${INHERIT}"]`
const CANONICAL = /^(-?)(\d+)(?:\.(\d+))?$/u

/** @type {Map<string, { group: string, decimal: string }>} */
const known = new Map()

/** The grouping and decimal marks of a language, from the platform's own number format. */
const separators = (/** @type {string} */ locale) => {
  const cached = known.get(locale)
  if (cached) return cached
  let parts = []
  try {
    parts = new Intl.NumberFormat(locale).formatToParts(1234567.5)
  } catch {
    parts = new Intl.NumberFormat('en').formatToParts(1234567.5)
  }
  const marks = {
    group: parts.find((part) => part.type === 'group')?.value ?? ',',
    decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
  }
  known.set(locale, marks)
  return marks
}

const escapeRegex = (/** @type {string} */ text) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

/**
 * The plain decimal ("-1234.5") a reader meant, or null when the text is not a number in that
 * language. Grouping marks are accepted only in groups of three; a single mark that cannot be
 * grouping (Vietnamese "12.5") reads as the decimal point of the other habit. Empty text stays empty.
 * @param {string} text
 * @param {string} locale
 * @returns {string | null}
 */
export const parseLocaleNumber = (text, locale) => {
  if (typeof text !== 'string') return null
  let value = text.replace(/[\s  ]/gu, '').replace(/^−/u, '-')
  if (value === '') return ''
  const negative = value.startsWith('-')
  if (negative || value.startsWith('+')) value = value.slice(1)
  const { group, decimal } = separators(locale)
  let whole = value
  let fraction = ''
  const decimalAt = value.indexOf(decimal)
  if (decimalAt >= 0) {
    if (value.lastIndexOf(decimal) !== decimalAt) return null
    whole = value.slice(0, decimalAt)
    fraction = value.slice(decimalAt + 1)
    if (!/^\d+$/u.test(fraction)) return null
  }
  if (!/^\d*$/u.test(whole)) {
    if (new RegExp(`^\\d{1,3}(?:${escapeRegex(group)}\\d{3})+$`, 'u').test(whole))
      whole = whole.split(group).join('')
    else {
      const at = whole.indexOf(group)
      const single = decimalAt < 0 && at > 0 && at === whole.lastIndexOf(group)
      if (!single || !/^\d+$/u.test(whole.slice(0, at)) || !/^\d+$/u.test(whole.slice(at + 1))) return null
      fraction = whole.slice(at + 1)
      whole = whole.slice(0, at)
    }
  }
  if (whole === '' && fraction === '') return null
  whole = whole.replace(/^0+(?=\d)/u, '') || '0'
  const zero = /^0+$/u.test(whole) && !/[1-9]/u.test(fraction)
  return `${negative && !zero ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`
}

/**
 * A plain decimal written for a language ("1.800.000" in Vietnamese). Anything else, such as text a
 * reader typed that is not a number, is shown as it is.
 * @param {string | number | null | undefined} value
 * @param {string} locale
 * @returns {string}
 */
export const formatLocaleNumber = (value, locale) => {
  const text = String(value ?? '').trim()
  const match = CANONICAL.exec(text)
  if (!match) return text
  const { group, decimal } = separators(locale)
  const whole = (match[2] ?? '').replace(/\B(?=(\d{3})+(?!\d))/gu, group)
  return `${match[1]}${whole}${match[3] ? `${decimal}${match[3]}` : ''}`
}

/**
 * The text an inheriting field shows in the reader's marks, and the locale it is written in. The page
 * serves such a field as a plain decimal, so "12.500" is twelve and a half until this runtime or the
 * reader writes it: any other text in the field came from the page and is read as data.
 * @type {WeakMap<object, { text: string, locale: string }>}
 */
const written = new WeakMap()

/**
 * The locale of a number field: its own, or for `inherit` the one its form names, then the language of
 * the nearest element that has one. Empty when there is none.
 * @param {Element} control
 * @returns {string}
 */
const localeOf = (control) => {
  const own = control.getAttribute('data-number-locale') ?? ''
  if (own !== INHERIT) return own
  const form = /** @type {HTMLInputElement} */ (control).form
  const named = form?.getAttribute('data-number-locale')
  if (named && named !== INHERIT) return named
  return control.closest('[lang]')?.getAttribute('lang')?.trim() ?? ''
}

/** Show an inheriting field's plain decimal in the reader's marks. @param {HTMLInputElement} control */
const showInherited = (control) => {
  const locale = localeOf(control)
  if (!locale) return
  const plain = numberControlValue(control)
  const text = CANONICAL.test(plain) ? formatLocaleNumber(plain, locale) : control.value
  if (text !== control.value) control.value = text
  // Text that is no number stays as the page wrote it, and stays the page's.
  if (CANONICAL.test(plain)) written.set(control, { text, locale })
}

/**
 * What a control holds as data: the plain decimal of a localized number field (its text, or the given
 * text such as its default value), and the text unchanged for any other control or a typo.
 * @param {{ value?: string, defaultValue?: string, getAttribute?: (name: string) => string | null }} control
 * @param {string} [text]
 * @returns {string}
 */
export const numberControlValue = (control, text) => {
  const shown = text ?? control?.value ?? ''
  let locale = control?.getAttribute?.('data-number-locale')
  if (!locale) return shown
  if (locale === INHERIT) {
    const held = written.get(control)
    // The default value is what the page served, a plain decimal, even where it looks like the text shown.
    if (!held || held.text !== shown || (text !== undefined && text === control.defaultValue)) return shown
    locale = held.locale
  }
  const parsed = parseLocaleNumber(shown, locale)
  return parsed === null ? shown : parsed
}

/**
 * Put each localized field's plain decimal in the form data, in place of the text it shows. A name the
 * form submits from anything else as well is left as it is.
 * @param {readonly { name: string, value: string, getAttribute(name: string): string | null }[]} controls
 * @param {{ getAll(name: string): unknown[], delete(name: string): void, append(name: string, value: string): void }} formData
 */
export const normalizeNumberEntries = (controls, formData) => {
  /** @type {Map<string, typeof controls[number][]>} */
  const byName = new Map()
  for (const control of controls) byName.set(control.name, [...(byName.get(control.name) ?? []), control])
  for (const [name, list] of byName) {
    const values = formData.getAll(name)
    if (values.length !== list.length || values.some((value) => typeof value !== 'string')) continue
    formData.delete(name)
    list.forEach((control, index) => {
      const text = /** @type {string} */ (values[index])
      formData.append(name, numberControlValue(control, text === control.value ? undefined : text))
    })
  }
}

const attached = new WeakSet()

/**
 * @param {Document} doc
 * @returns {() => void}
 */
export const attachNumberEntry = (doc = document) => {
  if (attached.has(doc)) return () => {}
  attached.add(doc)
  /** @param {Event} event */
  const regroup = (event) => {
    const input = /** @type {HTMLInputElement | null} */ (event.target)
    if (!input?.matches?.(FIELD) || input.readOnly) return
    if (input.matches(INHERITING)) {
      showInherited(input)
      return
    }
    const locale = input.getAttribute('data-number-locale') ?? ''
    const parsed = parseLocaleNumber(input.value, locale)
    if (!parsed) return
    const shown = formatLocaleNumber(parsed, locale)
    if (shown !== input.value) input.value = shown
  }
  /** @param {Event} event */
  const submit = (event) => {
    const form = /** @type {HTMLFormElement | null} */ (event.target)
    const formData = /** @type {FormDataEvent} */ (event).formData
    if (!form?.elements || !formData) return
    const controls = [...form.elements].filter(
      (control) =>
        /** @type {HTMLInputElement} */ (control).matches?.(FIELD) &&
        /** @type {HTMLInputElement} */ (control).name &&
        !(/** @type {HTMLInputElement} */ (control).disabled),
    )
    if (controls.length) normalizeNumberEntries(/** @type {HTMLInputElement[]} */ (controls), formData)
  }
  /** The page may have written the field since: show that as the reader writes it. @param {Event} event */
  const enter = (event) => {
    const input = /** @type {HTMLInputElement | null} */ (event.target)
    if (input?.matches?.(INHERITING)) showInherited(input)
  }
  /** @param {Event} event */
  const typed = (event) => {
    const input = /** @type {HTMLInputElement | null} */ (event.target)
    if (!input?.matches?.(INHERITING)) return
    const locale = localeOf(input)
    if (locale) written.set(input, { text: input.value, locale })
  }
  /** @param {Event} event */
  const reset = (event) => {
    const form = /** @type {HTMLFormElement | null} */ (event.target)
    if (!form?.elements) return
    // The event comes before the fields take their first values again, and before the page can cancel it.
    setTimeout(() => {
      if (event.defaultPrevented) return
      for (const control of form.elements) {
        if (!control.matches(INHERITING)) continue
        written.delete(control)
        showInherited(/** @type {HTMLInputElement} */ (control))
      }
    })
  }
  /** @param {ParentNode} root */
  const showAll = (root) => {
    for (const input of root.querySelectorAll?.(INHERITING) ?? [])
      showInherited(/** @type {HTMLInputElement} */ (input))
  }
  doc.addEventListener('focusin', enter, true)
  doc.addEventListener('input', typed, true)
  doc.addEventListener('reset', reset, true)
  doc.addEventListener('focusout', regroup, true)
  doc.addEventListener('formdata', submit, true)
  showAll(doc)
  const Observer = doc.defaultView?.MutationObserver
  const observer = Observer
    ? new Observer((records) => {
        for (const record of records)
          for (const node of record.addedNodes) {
            if (node.nodeType !== 1) continue
            const element = /** @type {Element} */ (node)
            if (element.matches(INHERITING)) showInherited(/** @type {HTMLInputElement} */ (element))
            else showAll(element)
          }
      })
    : null
  observer?.observe(doc, { childList: true, subtree: true })
  return () => {
    observer?.disconnect()
    doc.removeEventListener('focusin', enter, true)
    doc.removeEventListener('input', typed, true)
    doc.removeEventListener('reset', reset, true)
    doc.removeEventListener('focusout', regroup, true)
    doc.removeEventListener('formdata', submit, true)
    attached.delete(doc)
  }
}
