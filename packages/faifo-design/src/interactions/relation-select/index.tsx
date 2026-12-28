// Unlike its neighbors here, this is a ketjs-view *island*: it owns reactive state
// (`signal`) and fetches its own data (`/_ket/fn/...`, a ketjs runtime contract, not
// an application-specific one) rather than being a static, server-rendered control
// wired up by the shared `attachDesignSystemInteractions` delegator. A consuming app
// mounts it through its own island runtime (see `defineIsland` in `@faifoapp/ketjs-view`)
// and supplies the `manager` config that names which functions to call.

import { effect, signal } from '@faifoapp/ketjs-view'
import type { IslandController, IslandProps } from '@faifoapp/ketjs-view'
import { each, type RenderResult as TemplateResult } from '../../renderer.ts'
import { relationMenuPlacement } from './placement.ts'
import { searchText } from '../faifo-grid/values.ts'
import { firstInvalidControl, restoreRelationSelectionFocus } from './focus.ts'
import { Notice } from '../../primitives/feedback/index.tsx'
import { Field } from '../../primitives/field/index.tsx'
import { Icon } from '../../primitives/icon/index.tsx'
import {
  iconCheck,
  iconChevronDown,
  iconPlus,
  iconSearch,
  iconX,
} from '../../primitives/icon/symbols.generated.ts'

export const HOOKS = [
  'relation-select',
  'relation-native',
  'relation-trigger',
  'relation-value',
  'relation-caret',
  'relation-chips',
  'relation-chip',
  'relation-chip-clear',
  'relation-control',
  'relation-input',
  'relation-clear-all',
  'relation-menu',
  'relation-search',
  'relation-options',
  'relation-option',
  'relation-footer',
  'relation-empty',
  'relation-editor',
  'relation-dialog-toolbar',
  'relation-search-field',
  'relation-search-icon',
  'relation-dialog-list',
  'relation-dialog-row',
  'relation-dialog-main',
  'relation-dialog-meta',
  'relation-dialog-actions',
  'relation-dialog-content',
  'relation-dialog-subject',
  'relation-row-menu',
  'relation-row-more',
] as const

export type RelationOption = { value: string; label: string; description?: string | null }

export type RelationEditorField = {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'select'
  required?: boolean
  options?: RelationOption[]
}

export type RelationManager = {
  listFunction: string
  /** Encoded same-origin RPC context (tenant, branch, locale); supplied by the application. */
  requestQuery?: string
  /** Resolve a selected id absent from primed options through listFunction. */
  resolveParam?: string
  /** Read the server while typing in the inline picker, rather than filtering only primed options. */
  searchInDropdown?: boolean
  listInput?: Record<string, unknown>
  /** Required RPC inputs bound to named controls in the same native form. Changing a parent clears this selection. */
  listInputFields?: Record<string, string>
  searchParam?: string
  limitParam?: string
  limit?: number
  idField?: string
  labelField?: string
  descriptionField?: string
  saveFunction?: string
  /**
   * `false` keeps the **Edit** command off every row of the **More** dialog while
   * `saveFunction` still creates records. Defaults to `true`.
   */
  editable?: boolean
  saveDefaults?: Record<string, unknown>
  removeFunction?: string
  removeDefaults?: Record<string, unknown>
  fields?: RelationEditorField[]
  excludeIds?: string[]
}

export type RelationSelectLabels = {
  choose: string
  search: string
  more: string
  noRecords: string
  loading: string
  loadError: string
  dialogTitle: string
  close: string
  select: string
  create: string
  edit: string
  save: string
  cancel: string
  remove: string
  confirmRemove: string
  retry: string
  clear: string
  chosen: string
  /** The create dialog's title when it opens straight from a typed name (tags presentation); defaults to `create`. */
  createTitle?: string
  /** The footer action naming what was typed, `{query}` standing for it: "Create “{query}”". */
  createNamed?: string
}

export type RelationSelectConfig = {
  name: string
  ariaLabel: string
  /** Public field association for enhanced controls; existing callers may omit all three. */
  triggerId?: string
  invalid?: boolean
  describedBy?: string | null
  value?: string | null
  /**
   * Several records under one field name, joined by a comma on the way out.
   *
   * A repeated form key would not survive `readForm`, which builds a
   * `Record<string, string>` and keeps only the last value — so a multi-valued
   * field posts one comma-separated string, which is also what the routes that
   * take value lists already parse.
   */
  multiple?: boolean
  /**
   * How a multiple picker shows what it holds. `list` (the default) keeps a fixed
   * "add another" trigger with the chips beneath it. `tags` is a combobox: the
   * chips sit inside the control before a text input that searches as it is
   * typed, chosen records leave the list, and a manager with a `saveFunction`
   * creates the typed name in its dialog. Ignored unless `multiple`.
   */
  presentation?: 'list' | 'tags'
  values?: string[]
  options: RelationOption[]
  required?: boolean
  disabled?: boolean
  labels: RelationSelectLabels
  manager?: RelationManager
}

/** Client-only composition hooks; keep callbacks out of serialized island props. */
export type RelationSelectCallbacks = {
  options?: () => RelationOption[]
  disabled?: () => boolean
  onSelect?: (option: RelationOption) => void
  onChange?: (values: string[]) => void
  /** Return an option to add and select it. A void callback handles creation itself. */
  onCreate?: (query: string) => RelationOption | Promise<RelationOption> | Promise<void> | void
  /** An add-to-list picker returns to its placeholder after each selection. */
  resetAfterSelect?: boolean
}

type RelationRow = Record<string, unknown>
type RelationEditor = { id: string; row: RelationRow }
type RelationSelectIslandProps = IslandProps & { id: string; config: RelationSelectConfig }
type ApiPayload = {
  ok?: boolean
  value?: unknown
  message?: unknown
  errors?: Array<{ message?: unknown; code?: unknown }>
}

const array = <Value,>(value: unknown): Value[] => (Array.isArray(value) ? (value as Value[]) : [])
const string = (value: unknown): string => (value == null ? '' : String(value))

const callApi = async (
  name: string,
  input: unknown,
  requestSignal?: AbortSignal,
  requestQuery?: string,
): Promise<unknown> => {
  const response = await fetch(
    `/_ket/fn/${encodeURIComponent(name)}${requestQuery ? `?${requestQuery.replace(/^\?/, '')}` : ''}`,
    {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
      signal: requestSignal,
    },
  )
  const payload = (await response.json()) as ApiPayload
  if (!response.ok || payload.ok === false) {
    const domainError = array<{ message?: unknown; code?: unknown }>(payload.errors)[0]
    throw new Error(
      string(domainError?.message ?? domainError?.code ?? payload.message ?? `HTTP ${response.status}`),
    )
  }
  return payload.value
}

/**
 * Records a manager picker learned after its props were written: one it created, or a
 * search result it chose. A record form re-mounts its islands from props that predate
 * them, so without this the choice loses its label (the native select cannot hold it)
 * and the list loses the new record until the page reloads. Keyed by the list function,
 * so every picker of that list on the page knows them.
 */
const learnedOptions = new Map<string, RelationOption[]>()
const learnOption = (key: string, option: RelationOption): void => {
  const held = learnedOptions.get(key) ?? []
  learnedOptions.set(key, [...held.filter((entry) => string(entry.value) !== string(option.value)), option])
}
const forgetOption = (key: string, id: string): void => {
  const held = learnedOptions.get(key)
  if (held)
    learnedOptions.set(
      key,
      held.filter((entry) => string(entry.value) !== id),
    )
}

export const relationSelectInitialValues = (config: RelationSelectConfig): string[] =>
  config.multiple === true
    ? array<unknown>(config.values).map(string).filter(Boolean)
    : [string(config.value)].filter(Boolean)

export function createRelationSelectView(
  props: RelationSelectIslandProps,
  callbacks: RelationSelectCallbacks = {},
): IslandController & { getSelectedValues(): string[] } {
  const { id: islandId, config } = props
  const labels = config.labels
  const manager = config.manager
  // One representation for both modes: an array of chosen ids. Single-select is
  // the array of length 0 or 1, so downstream code only branches where the UI
  // genuinely differs — the trigger and the chips.
  const multiple = config.multiple === true
  const tags = multiple && config.presentation === 'tags'
  const inputId = config.triggerId || `${islandId}-relation-input`
  const chosen = signal(relationSelectInitialValues(config))
  const selected = (): string => chosen()[0] ?? ''
  const isChosen = (value: unknown): boolean => chosen().includes(string(value))
  // Pickers of one list function over different inputs (the values of one attribute and of
  // another) are different lists: a record created in one must not join the other.
  const learnedKey = manager?.listFunction
    ? `${manager.listFunction}${manager.listInput ? JSON.stringify(manager.listInput) : ''}`
    : ''
  const primed = array<RelationOption>(config.options)
  const learned = learnedOptions.get(learnedKey) ?? []
  const learnedAs = (value: unknown) => learned.find((entry) => string(entry.value) === string(value))
  // A record renamed here keeps its new label; one created here joins the list.
  const options = signal<RelationOption[]>([
    ...primed.map((entry) => learnedAs(entry.value) ?? entry),
    ...learned.filter((entry) => !primed.some((held) => string(held.value) === string(entry.value))),
  ])
  const unresolved = manager?.resolveParam
    ? chosen().filter((id) => !options().some((option) => option.value === id))
    : []
  if (unresolved.length)
    options.set([...options(), ...unresolved.map((value) => ({ value, label: config.labels.loading }))])
  const availableOptions = (): RelationOption[] => callbacks.options?.() ?? options()
  const dependenciesReady = signal(!Object.keys(manager?.listInputFields ?? {}).length)
  let readListInput = (): Record<string, unknown> => ({ ...manager?.listInput })
  const disabled = (): boolean => !dependenciesReady() || (callbacks.disabled?.() ?? config.disabled === true)
  const open = signal(false)
  const dialog = signal(false)
  const query = signal('')
  const rows = signal<RelationRow[]>([])
  const dropdownRows = signal<{ query: string; options: RelationOption[] } | null>(null)
  const loading = signal(false)
  const error = signal('')
  const creating = signal(false)
  const createError = signal('')
  let createContext = 0
  const resetCreateFeedback = (): void => {
    createContext += 1
    createError.set('')
  }
  const closePicker = (): void => {
    resetCreateFeedback()
    open.set(false)
  }
  const setQuery = (next: string): void => {
    if (next !== query()) resetCreateFeedback()
    query.set(next)
  }
  const createFeedback = () =>
    createError() ? Notice({ title: createError(), message: '', tone: 'danger' }) : null
  // Whether `error` is a save or a removal the server refused, rather than a list that did not load.
  const refused = signal(false)
  const editor = signal<RelationEditor | null>(null)
  const pendingRemove = signal('')
  // The row whose "more" menu is open, and the side of its button the panel takes.
  const rowMenu = signal<{ id: string; placement: 'bottom' | 'top' } | null>(null)
  // The tags presentation: the option the arrow keys stand on, and whether the dialog
  // opened only to create the typed name.
  const active = signal(0)
  const quick = signal(false)
  let host: HTMLElement | null = null
  let activeRequest: AbortController | null = null
  let resolveRequest: AbortController | null = null
  let searchTimer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let removing = false
  let rowMenuOpener: HTMLElement | null = null

  const rowId = (row: RelationRow): string => string(row[manager?.idField ?? 'id'])
  const rowLabel = (row: RelationRow): string =>
    string(row[manager?.labelField ?? 'name']) || labels.noRecords
  const rowDescription = (row: RelationRow): string => string(row[manager?.descriptionField ?? 'ref'])
  const selectedLabel = (): string =>
    options().find((entry) => string(entry.value) === selected())?.label ?? labels.choose

  // Every loaded match of the typed text, before the dropdown's limit.
  const matchingOptions = (): RelationOption[] => {
    if (manager?.searchInDropdown && dropdownRows()?.query === query().trim()) return dropdownRows()!.options
    if (manager?.searchInDropdown && query().trim()) return []
    // Typed as people type, often without accents: "bong" finds "Bông", as the grid does.
    const needle = searchText(query())
    return needle
      ? availableOptions().filter((entry) =>
          searchText(`${string(entry.label)} ${string(entry.description)}`).includes(needle),
        )
      : availableOptions()
  }
  const filteredOptions = (): RelationOption[] => {
    const held = matchingOptions()
    // Only a manager can browse past the dropdown; a local picker lists every match.
    return callbacks.options || !manager ? held : held.slice(0, 7)
  }

  const rememberOption = (option: RelationOption): void => {
    if (!options().some((entry) => string(entry.value) === option.value)) {
      options.set([...options(), option])
      if (learnedKey && option.value) learnOption(learnedKey, option)
    }
  }

  const choose = (value: unknown, label: unknown, description: unknown = ''): void => {
    if (disabled()) return
    resetCreateFeedback()
    const id = string(value)
    const option = { value: id, label: string(label), description: string(description) }
    rememberOption(option)
    if (multiple) {
      chosen.set(isChosen(id) ? chosen().filter((held) => held !== id) : [...chosen(), id])
      // A tag picker closes on a choice and keeps focus in its input for the next one.
      if (tags) {
        closePicker()
        setQuery('')
        active.set(0)
      }
      callbacks.onSelect?.(option)
      return
    }
    // A choice made in the dropdown or the dialog hands the keyboard back to the field.
    const returning = open() || dialog()
    chosen.set(id ? [id] : [])
    closePicker()
    dialog.set(false)
    active.set(0)
    setQuery('')
    editor.set(null)
    pendingRemove.set('')
    if (callbacks.resetAfterSelect) chosen.set([])
    callbacks.onSelect?.(option)
    if (returning) focusInput()
  }

  const unchoose = (value: unknown): void => {
    chosen.set(chosen().filter((held) => held !== string(value)))
  }

  const labelOf = (value: unknown): string =>
    options().find((entry) => string(entry.value) === string(value))?.label ?? string(value)

  const loadRows = async (): Promise<void> => {
    if (!manager?.listFunction || !dependenciesReady()) return
    activeRequest?.abort()
    const request = new AbortController()
    activeRequest = request
    loading.set(true)
    error.set('')
    try {
      const input = readListInput()
      input[manager.searchParam ?? 'search'] = query().trim()
      input[manager.limitParam ?? 'limit'] = manager.limit ?? 80
      const value = await callApi(manager.listFunction, input, request.signal, manager.requestQuery)
      if (disposed || activeRequest !== request) return
      const excluded = new Set(array<unknown>(manager.excludeIds).map(string))
      const result = array<RelationRow>(value).filter((row) => !excluded.has(rowId(row)))
      rows.set(result)
      if (manager.searchInDropdown)
        dropdownRows.set({
          query: String(input[manager.searchParam ?? 'search']),
          options: result.map((row) => ({
            value: rowId(row),
            label: rowLabel(row),
            description: rowDescription(row),
          })),
        })
    } catch (caught) {
      if (disposed || activeRequest !== request || (caught instanceof Error && caught.name === 'AbortError'))
        return
      refused.set(false)
      error.set(caught instanceof Error ? caught.message : labels.loadError)
    } finally {
      if (activeRequest === request) loading.set(false)
    }
  }

  const openDialog = async (): Promise<void> => {
    closePicker()
    dialog.set(true)
    editor.set(null)
    pendingRemove.set('')
    rowMenu.set(null)
    focusWithin('[data-ui="relation-dialog-toolbar"] input')
    await loadRows()
  }

  const closeDialog = (event?: Event): void => {
    // A manager dialog may sit inside a record modal. Closing this layer must
    // not reach the record modal's document-level close handler.
    event?.stopPropagation()
    const returning = quick()
    dialog.set(false)
    editor.set(null)
    pendingRemove.set('')
    rowMenu.set(null)
    error.set('')
    quick.set(false)
    if (returning) focusInput()
  }

  // The input again, after a choice the host may have answered by mounting this picker anew.
  const focusInput = (): void => {
    if (typeof document === 'undefined') return
    // A single picker's field is its trigger, which only carries an id when the host gave one.
    const find = () =>
      document.getElementById(inputId) ??
      host?.querySelector<HTMLElement>('[data-ui="relation-trigger"], [data-ui="relation-input"]') ??
      null
    queueMicrotask(() => find()?.focus())
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => find()?.focus())
  }
  // A dialog takes the focus it was opened for: the search of the list, the first field of the form.
  const editorControl = '[data-ui="relation-editor"] :is(input, select, textarea)'
  const focusWithin = (selector: string): void =>
    queueMicrotask(() => host?.querySelector<HTMLElement>(selector)?.focus())
  const edit = (next: RelationEditor): void => {
    pendingRemove.set('')
    rowMenu.set(null)
    editor.set(next)
    focusWithin(editorControl)
  }
  // A tag picker creates what was typed: in the manager's dialog, its name filled in,
  // else through the host's own `onCreate`.
  const canCreate = (): boolean =>
    Boolean(manager?.saveFunction && manager.fields?.length) || !!callbacks.onCreate
  const createWithCallback = async (): Promise<void> => {
    const onCreate = callbacks.onCreate
    if (!onCreate || disabled() || creating()) return
    creating.set(true)
    resetCreateFeedback()
    const context = createContext
    try {
      const result = onCreate(query().trim())
      const option = result && (await result)
      if (disposed) return
      if (context !== createContext) {
        if (option) rememberOption(option)
        return
      }
      if (option) choose(option.value, option.label, option.description)
      else {
        closePicker()
        setQuery('')
      }
    } catch (caught) {
      if (!disposed && context === createContext) {
        createError.set(caught instanceof Error ? caught.message : labels.loadError)
      }
    } finally {
      if (!disposed) creating.set(false)
    }
  }
  const createTyped = (): void => {
    if (disabled()) return
    const name = query().trim()
    if (manager?.saveFunction && manager.fields?.length) {
      closePicker()
      setQuery('')
      quick.set(true)
      dialog.set(true)
      pendingRemove.set('')
      error.set('')
      editor.set({ id: '', row: { ...(manager.saveDefaults ?? {}), [manager.labelField ?? 'name']: name } })
      focusWithin(editorControl)
      return
    }
    void createWithCallback()
  }

  const searchManager = (event: Event): void => {
    if (!(event.currentTarget instanceof HTMLInputElement)) return
    setQuery(event.currentTarget.value)
    rowMenu.set(null)
    pendingRemove.set('')
    activeRequest?.abort()
    activeRequest = null
    loading.set(true)
    error.set('')
    clearTimeout(searchTimer)
    searchTimer = setTimeout(loadRows, 180)
  }

  const save = async (event: Event): Promise<void> => {
    event.preventDefault()
    if (!manager?.saveFunction || !(event.currentTarget instanceof HTMLFormElement)) return
    const editing = editor()
    const id = editing?.id || crypto.randomUUID()
    const payload: Record<string, unknown> = { ...(manager.saveDefaults ?? {}), id }
    for (const [name, value] of new FormData(event.currentTarget).entries()) payload[name] = string(value)
    loading.set(true)
    error.set('')
    const form = event.currentTarget
    try {
      const saved = await callApi(manager.saveFunction, payload, undefined, manager.requestQuery)
      const label = string(payload[manager.labelField ?? 'name'])
      if (!editing?.id) {
        // A server that names its records answers with the id it gave; the picker keeps that one.
        const given = saved && typeof saved === 'object' ? rowId(saved as RelationRow) : ''
        const created = given || id
        // The host learns a record now exists (a record form reads its context again, so its
        // own data names it) before the choice reaches its form.
        form.dispatchEvent(
          new CustomEvent('faifo:relation-created', {
            bubbles: true,
            detail: { name: config.name, option: { value: created, label } },
          }),
        )
        choose(created, label)
        if (quick()) closeDialog()
        else if (multiple) {
          editor.set(null)
          await loadRows()
        }
        return
      }
      options.set(
        options().map((entry) =>
          string(entry.value) === id ? { ...entry, label: label || entry.label } : entry,
        ),
      )
      const renamed = options().find((entry) => string(entry.value) === id)
      if (learnedKey && renamed && label) learnOption(learnedKey, renamed)
      editor.set(null)
      await loadRows()
    } catch (caught) {
      refused.set(true)
      error.set(caught instanceof Error ? caught.message : labels.loadError)
    } finally {
      loading.set(false)
    }
  }

  const remove = async (row: RelationRow): Promise<void> => {
    const id = rowId(row)
    if (pendingRemove() !== id) {
      pendingRemove.set(id)
      return
    }
    // The list stays on screen while the removal runs: a second press must not send it twice.
    if (!manager?.removeFunction || removing) return
    removing = true
    loading.set(true)
    error.set('')
    try {
      await callApi(
        manager.removeFunction,
        { ...(manager.removeDefaults ?? {}), id },
        undefined,
        manager.requestQuery,
      )
      unchoose(id)
      options.set(options().filter((entry) => string(entry.value) !== id))
      forgetOption(learnedKey, id)
      pendingRemove.set('')
      await loadRows()
    } catch (caught) {
      refused.set(true)
      // The question is over: the row goes back to its commands, the refusal says why.
      pendingRemove.set('')
      error.set(caught instanceof Error ? caught.message : labels.loadError)
    } finally {
      removing = false
      loading.set(false)
    }
  }

  // The editor's fields are the design system's own Field, so they read as every other form does.
  const editorField = (field: RelationEditorField): TemplateResult => {
    const held = editor()?.row ?? manager?.saveDefaults ?? {}
    return Field({
      id: `${islandId}-relation-editor-${field.name}`,
      name: field.name,
      label: field.label,
      type: field.type ?? 'text',
      value: string(held[field.name]),
      required: field.required === true,
      ...(field.type === 'select' ? { options: array<RelationOption>(field.options) } : {}),
    })
  }

  const editorFormId = `${islandId}-relation-editor`
  const editorActions = (): TemplateResult => (
    <div data-ui="action-group" class="fd-action-group">
      <button
        data-ui="action"
        class="fd-action"
        data-variant="tertiary"
        type="button"
        onClick={() => (quick() ? closeDialog() : editor.set(null))}
      >
        {labels.cancel}
      </button>
      <button
        data-ui="action"
        class="fd-action"
        data-variant="primary"
        type="submit"
        form={editorFormId}
        disabled={loading()}
      >
        {labels.save}
      </button>
    </div>
  )
  // The form is the dialog's whole body, whether it opened from a typed name or from the
  // list: one column of fields, its actions in the dialog's footer.
  const editorForm = (): TemplateResult => (
    <form
      data-ui="relation-editor"
      class="fd-relation-editor"
      data-presentation={quick() ? 'plain' : undefined}
      id={editorFormId}
      onSubmit={save}
    >
      <div data-ui="form-grid" class="fd-form-grid" data-columns="1">
        {each(array<RelationEditorField>(manager?.fields), (field) => field.name, editorField)}
      </div>
    </form>
  )

  // Editing and removing sit behind one "more" button per row, so a row is its name, the
  // choice and that button. The button is named by the commands it holds.
  // A manager that only creates (`editable: false`) keeps Edit off its rows.
  const canEdit = Boolean(manager?.saveFunction) && manager?.editable !== false
  const rowMenuLabel = [canEdit ? labels.edit : '', manager?.removeFunction ? labels.remove : '']
    .filter(Boolean)
    .join(' / ')
  const closeRowMenu = (refocus = false): void => {
    if (!rowMenu()) return
    rowMenu.set(null)
    if (refocus && rowMenuOpener?.isConnected) rowMenuOpener.focus()
  }
  const toggleRowMenu = (id: string, event: Event): void => {
    if (rowMenu()?.id === id) {
      closeRowMenu()
      return
    }
    const opener = event.currentTarget
    let placement: 'bottom' | 'top' = 'bottom'
    if (typeof HTMLElement !== 'undefined' && opener instanceof HTMLElement) {
      rowMenuOpener = opener
      // The list scrolls and would cut a panel hanging below its last rows: two commands
      // need about six rem, so nearer the end than that the panel opens upward.
      const frame = opener.closest('[data-ui="relation-dialog-content"]')
      if (frame instanceof HTMLElement)
        placement =
          frame.getBoundingClientRect().bottom - opener.getBoundingClientRect().bottom < 104
            ? 'top'
            : 'bottom'
    }
    pendingRemove.set('')
    rowMenu.set({ id, placement })
    focusWithin('[data-ui="relation-row-menu"] [data-ui="menu-item"]')
  }
  const rowMenuKeys = (event: Event): void => {
    if (!(event instanceof KeyboardEvent) || !(event.currentTarget instanceof HTMLElement)) return
    if (event.key === 'Tab') {
      closeRowMenu()
      return
    }
    const step = { ArrowDown: 1, ArrowUp: -1, Home: 0, End: 0 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-ui="menu-item"]')]
    const at = items.indexOf(document.activeElement as HTMLElement)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : (at + step + items.length) % items.length
    items[next]?.focus()
  }
  const rowMenuView = (row: RelationRow, id: string): TemplateResult => {
    const shown = rowMenu()?.id === id
    return (
      <div
        data-ui="relation-row-menu"
        class="fd-relation-row-menu"
        data-placement={shown ? rowMenu()?.placement : undefined}
      >
        <button
          data-ui="action"
          class="fd-action"
          data-size="compact"
          data-variant="tertiary"
          data-icon-only="true"
          type="button"
          aria-haspopup="menu"
          aria-expanded={String(shown)}
          aria-label={rowMenuLabel}
          title={rowMenuLabel}
          onClick={(event: Event) => toggleRowMenu(id, event)}
        >
          <svg
            data-ui="relation-row-more"
            class="fd-relation-row-more"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <circle cx="3" cy="8" r="1.25" />
            <circle cx="8" cy="8" r="1.25" />
            <circle cx="13" cy="8" r="1.25" />
          </svg>
        </button>
        {shown ? (
          <div
            data-ui="menu-panel"
            class="fd-menu-panel"
            role="menu"
            aria-label={rowMenuLabel}
            onKeyDown={rowMenuKeys}
          >
            {canEdit ? (
              <button
                data-ui="menu-item"
                class="fd-menu-item"
                role="menuitem"
                type="button"
                onClick={() => {
                  closeRowMenu()
                  edit({ id, row })
                }}
              >
                <span data-ui="menu-item-copy" class="fd-menu-item-copy">
                  <span>{labels.edit}</span>
                </span>
              </button>
            ) : null}
            {manager?.removeFunction ? (
              <button
                data-ui="menu-item"
                class="fd-menu-item"
                data-destructive="true"
                role="menuitem"
                type="button"
                onClick={() => {
                  closeRowMenu()
                  remove(row)
                  // The row now asks to confirm; the focus lands on the way back, not on the removal.
                  focusWithin('[data-ui="relation-dialog-row"][data-pending="true"] [data-ui="action"]')
                }}
              >
                <span data-ui="menu-item-copy" class="fd-menu-item-copy">
                  <span>{labels.remove}</span>
                </span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    )
  }

  const managerRow = (row: RelationRow): TemplateResult => {
    const id = rowId(row)
    const description = rowDescription(row)
    const pending = pendingRemove() === id
    return (
      <li
        data-ui="relation-dialog-row"
        class="fd-relation-dialog-row"
        data-selected={String(isChosen(id))}
        data-pending={pending ? 'true' : undefined}
      >
        <button
          data-ui="relation-dialog-main"
          class="fd-relation-dialog-main"
          type="button"
          aria-pressed={multiple ? String(isChosen(id)) : null}
          onClick={() => choose(id, rowLabel(row), description)}
        >
          <strong>
            {rowLabel(row)} {isChosen(id) && <Icon icon={iconCheck} size="small" tone="muted" />}
          </strong>
          {description ? (
            <small data-ui="relation-dialog-meta" class="fd-relation-dialog-meta">
              {description}
            </small>
          ) : null}
        </button>
        {pending ? (
          // Asked to remove, the row answers in place: a way back, and the removal itself.
          <div data-ui="relation-dialog-actions" class="fd-relation-dialog-actions">
            <button
              data-ui="action"
              class="fd-action"
              data-size="compact"
              data-variant="tertiary"
              type="button"
              onClick={() => pendingRemove.set('')}
            >
              {labels.cancel}
            </button>
            <button
              data-ui="action"
              class="fd-action"
              data-size="compact"
              data-variant="primary"
              data-tone="danger"
              type="button"
              onClick={() => remove(row)}
            >
              {labels.confirmRemove}
            </button>
          </div>
        ) : (
          <div data-ui="relation-dialog-actions" class="fd-relation-dialog-actions">
            <button
              data-ui="action"
              class="fd-action"
              data-size="compact"
              data-variant="secondary"
              type="button"
              aria-pressed={isChosen(id) ? 'true' : null}
              onClick={() => choose(id, rowLabel(row), description)}
            >
              {isChosen(id) ? labels.chosen : labels.select}
            </button>
            {rowMenuLabel ? rowMenuView(row, id) : null}
          </div>
        )}
      </li>
    )
  }

  // What the dialog is doing names it: browsing, adding a record, or editing the one named beside the verb.
  const dialogHeading = (): TemplateResult | string => {
    const editing = editor()
    if (!editing) return labels.dialogTitle
    if (!editing.id) return labels.createTitle ?? labels.create
    return (
      <>
        {labels.edit}{' '}
        <span data-ui="relation-dialog-subject" class="fd-relation-dialog-subject">
          {rowLabel(editing.row)}
        </span>
      </>
    )
  }

  const dialogView = (): TemplateResult => (
    <div data-ui="modal-layer" class="fd-modal-layer" data-presentation="dialog">
      <button
        data-ui="modal-backdrop"
        class="fd-modal-backdrop"
        type="button"
        aria-label={labels.close}
        onClick={closeDialog}
      >
        <span>{labels.close}</span>
      </button>
      <section
        data-ui="modal-sheet"
        class="fd-modal-sheet"
        data-size="small"
        data-height={editor() ? undefined : 'fixed'}
        data-relation-dialog={editor() ? 'form' : 'browse'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${islandId}-relation-title`}
        onPointerDown={(event: Event) => {
          if (event.target instanceof Element && !event.target.closest('[data-ui="relation-row-menu"]'))
            closeRowMenu()
        }}
      >
        <header data-ui="modal-head" class="fd-modal-head">
          <h2 data-ui="modal-title" class="fd-modal-title" id={`${islandId}-relation-title`}>
            {dialogHeading()}
          </h2>
          <button
            data-ui="modal-close"
            class="fd-modal-close"
            type="button"
            aria-label={labels.close}
            title={labels.close}
            onClick={closeDialog}
          >
            <Icon icon={iconX} size="small" />
          </button>
        </header>
        <div data-ui="modal-body" class="fd-modal-body">
          {quick() || editor() ? null : (
            <div data-ui="relation-dialog-toolbar" class="fd-relation-dialog-toolbar">
              <div data-ui="relation-search-field" class="fd-relation-search-field">
                <span data-ui="relation-search-icon" class="fd-relation-search-icon" aria-hidden="true">
                  <Icon icon={iconSearch} size="small" />
                </span>
                <input
                  data-ui="field-control"
                  class="fd-field-control"
                  type="search"
                  value={query()}
                  autocomplete="off"
                  placeholder={labels.search}
                  aria-label={labels.search}
                  onInput={searchManager}
                />
              </div>
              {manager?.saveFunction ? (
                <button
                  data-ui="action"
                  class="fd-action"
                  data-variant="secondary"
                  type="button"
                  onClick={() => edit({ id: '', row: manager.saveDefaults ?? {} })}
                >
                  <Icon icon={iconPlus} size="small" />
                  {labels.create}
                </button>
              ) : null}
            </div>
          )}
          <div
            data-ui="relation-dialog-content"
            class="fd-relation-dialog-content"
            aria-busy={loading() ? 'true' : null}
          >
            {error()
              ? refused()
                ? // A refused save or removal is its own sentence: there is no list to load again.
                  Notice({ title: error(), message: '', tone: 'danger' })
                : Notice({
                    title: labels.loadError,
                    message: error(),
                    tone: 'danger',
                    actions: (
                      <button
                        data-ui="action"
                        class="fd-action"
                        data-variant="secondary"
                        type="button"
                        onClick={loadRows}
                      >
                        {labels.retry}
                      </button>
                    ),
                  })
              : null}
            {editor() ? (
              editorForm()
            ) : rows().length ? (
              // The list stays while a search or a removal is on its way, so the dialog never blinks.
              <ul data-ui="relation-dialog-list" class="fd-relation-dialog-list">
                {each(rows(), rowId, managerRow)}
              </ul>
            ) : loading() ? (
              <p data-ui="relation-empty" class="fd-relation-empty" role="status">
                {labels.loading}
              </p>
            ) : (
              <p data-ui="relation-empty" class="fd-relation-empty">
                {labels.noRecords}
              </p>
            )}
          </div>
        </div>
        {editor() ? (
          <footer data-ui="modal-actions" class="fd-modal-actions">
            {editorActions()}
          </footer>
        ) : null}
      </section>
    </div>
  )

  const handleKeydown = (event: Event): void => {
    if (!(event instanceof KeyboardEvent) || event.key !== 'Escape') return
    if (!open() && !dialog()) return
    event.preventDefault()
    event.stopPropagation()
    // Inside the dialog, Escape first leaves what is open on a row: its menu, or its question.
    if (rowMenu()) {
      closeRowMenu(true)
      return
    }
    if (pendingRemove()) {
      pendingRemove.set('')
      return
    }
    const trigger = (event.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>(
      '[data-ui="relation-trigger"], [data-ui="relation-input"]',
    )
    closePicker()
    closeDialog()
    trigger?.focus()
  }

  // ── The single picker's search ─────────────────────────────────────────────
  // The arrows walk the matches and, after them, the command creating what was typed;
  // Enter takes the one they stand on and never submits the form around the picker.
  // A multiple list keeps its dropdown as it was: no create command, no keyboard path.
  // A name that is already a record's label offers no create command: it would duplicate it.
  // A server search must have answered for this very text first; while it is pending or
  // has failed, nobody knows whether the name exists.
  const createOffered = (): boolean => {
    const typed = query().trim()
    if (multiple || !typed || !canCreate() || (callbacks.onCreate && !labels.createNamed)) return false
    if (manager?.searchInDropdown && (loading() || error() || dropdownRows()?.query !== typed)) return false
    const needle = searchText(typed)
    return !matchingOptions().some((entry) => searchText(string(entry.label)) === needle)
  }
  const searchKeydown = (event: Event): void => {
    if (multiple || !(event instanceof KeyboardEvent)) return
    // Keys that confirm an input method's composition belong to it, not to the list.
    if (event.isComposing || event.keyCode === 229) return
    const list = filteredOptions()
    const last = list.length - (createOffered() ? 0 : 1)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      active.set(Math.min(Math.max(active() + step, 0), Math.max(last, 0)))
      return
    }
    if (event.key !== 'Enter') return
    event.preventDefault()
    const entry = list[active()]
    if (entry) choose(entry.value, entry.label, entry.description)
    else if (createOffered()) createTyped()
  }
  const createId = `${islandId}-relation-create`
  const activeId = (): string | undefined => {
    if (multiple) return undefined
    const list = filteredOptions()
    if (active() < list.length) return list.length ? optionId(active()) : undefined
    return createOffered() ? createId : undefined
  }

  // A refused submit fires `invalid` on every invalid control of the form, in form order, and the
  // browser then focuses the first one whose event was not cancelled. The hidden native select
  // cancels its own report, so the picker focuses its visible control only when it is the first
  // invalid control; otherwise it leaves the focus to the control before it. When it is first, it
  // also cancels the reports of the controls after it in the same validation, which all run in
  // one task, so the browser does not move the focus on to one of them. Like a native select, it
  // does not open its list for an error: the person opens it when they are ready to choose.
  const handleInvalid = (event: Event): void => {
    event.preventDefault()
    const control = event.currentTarget
    if (!(control instanceof HTMLSelectElement)) return
    if (firstInvalidControl(control) !== control) return
    const form = control.form
    if (form) {
      const keepFocus = (later: Event): void => {
        if (later.target !== control) later.preventDefault()
      }
      form.addEventListener('invalid', keepFocus, true)
      setTimeout(() => form.removeEventListener('invalid', keepFocus, true))
    }
    control.parentElement
      ?.querySelector<HTMLElement>('[data-ui="relation-trigger"], [data-ui="relation-input"]')
      ?.focus()
  }

  // ── The tags presentation ──────────────────────────────────────────────────
  // What may still be added: the matches of what is typed, without those already chosen.
  const tagOptions = (): RelationOption[] => filteredOptions().filter((entry) => !isChosen(entry.value))
  const optionId = (index: number): string => `${islandId}-relation-option-${index}`
  const openTags = (): void => {
    if (disabled() || open()) return
    active.set(0)
    open.set(true)
    if (manager?.searchInDropdown) void loadRows()
  }
  const tagInput = (event: Event): void => {
    if (!(event.currentTarget instanceof HTMLInputElement)) return
    if (manager?.searchInDropdown) searchManager(event)
    else setQuery(event.currentTarget.value)
    active.set(0)
    if (!open() && !disabled()) open.set(true)
  }
  const tagKeydown = (event: Event): void => {
    if (!(event instanceof KeyboardEvent)) return
    const list = tagOptions()
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open()) {
        openTags()
        return
      }
      const step = event.key === 'ArrowDown' ? 1 : -1
      active.set(Math.min(Math.max(active() + step, 0), Math.max(list.length - 1, 0)))
      return
    }
    // Enter picks the option it stands on, or creates what was typed; it never submits the form.
    if (event.key === 'Enter') {
      event.preventDefault()
      const entry = open() ? list[active()] : undefined
      if (entry) choose(entry.value, entry.label, entry.description)
      else if (open() && query().trim() && canCreate()) createTyped()
      else openTags()
      return
    }
    if (event.key === 'Backspace' && !query() && chosen().length && !disabled()) {
      event.preventDefault()
      unchoose(chosen().at(-1))
      return
    }
    if (event.key === 'Tab') closePicker()
  }
  const tagsView = (): TemplateResult => (
    <div
      data-ui="relation-select"
      class="fd-relation-select"
      data-presentation="tags"
      role="group"
      aria-label={config.ariaLabel}
      onKeydown={handleKeydown}
    >
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: the off-tab native control preserves form submission and constraint validation while the adjacent input is the accessible interactive control. */}
      <select
        data-ui="relation-native"
        class="fd-relation-native"
        name={config.name}
        required={config.required === true}
        disabled={disabled()}
        tabindex="-1"
        aria-hidden="true"
        onInvalid={handleInvalid}
      >
        <option value="" selected={!chosen().length} />
        {chosen().length ? (
          <option value={chosen().join(',')} selected>
            {chosen().map(labelOf).join(', ')}
          </option>
        ) : null}
      </select>
      {/* The control box is the pointer target for the whole field; the input inside it is the keyboard one. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: the box only forwards a pointer to the input inside it, which owns the keyboard path (arrows, Enter, Backspace, Escape) and the combobox role. */}
      <div
        data-ui="relation-control"
        class="fd-relation-control"
        data-disabled={disabled() ? 'true' : undefined}
        data-invalid={config.invalid === true ? 'true' : undefined}
        data-open={String(open())}
        onClick={(event: Event) => {
          if (disabled()) return
          const target = event.target as HTMLElement | null
          if (target?.closest?.('[data-ui="relation-chip-clear"], [data-ui="relation-clear-all"]')) return
          const box = event.currentTarget as HTMLElement | null
          box?.querySelector<HTMLElement>('[data-ui="relation-input"]')?.focus()
          if (open() && target?.getAttribute?.('data-ui') !== 'relation-input') closePicker()
          else openTags()
        }}
      >
        {chosen().length ? (
          <ul data-ui="relation-chips" class="fd-relation-chips" aria-label={labels.chosen}>
            {each(
              chosen(),
              (value) => value,
              (value) => (
                <li data-ui="relation-chip" class="fd-relation-chip">
                  <span>{labelOf(value)}</span>
                  <button
                    data-ui="relation-chip-clear"
                    class="fd-relation-chip-clear"
                    type="button"
                    tabindex="-1"
                    aria-label={`${labels.clear}: ${labelOf(value)}`}
                    title={labels.clear}
                    disabled={disabled()}
                    onClick={() => unchoose(value)}
                  >
                    <Icon icon={iconX} size="small" />
                  </button>
                </li>
              ),
            )}
          </ul>
        ) : null}
        <input
          data-ui="relation-input"
          class="fd-relation-input"
          id={inputId}
          type="text"
          role="combobox"
          value={query()}
          autocomplete="off"
          placeholder={chosen().length ? '' : labels.choose}
          aria-label={config.ariaLabel}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={String(open())}
          aria-controls={`${islandId}-relation-options`}
          aria-activedescendant={open() && tagOptions().length ? optionId(active()) : undefined}
          aria-invalid={config.invalid === true ? 'true' : undefined}
          aria-describedby={config.describedBy || undefined}
          disabled={disabled()}
          onInput={tagInput}
          onKeydown={tagKeydown}
        />
        {chosen().length && !disabled() ? (
          <button
            data-ui="relation-clear-all"
            class="fd-relation-clear-all"
            type="button"
            tabindex="-1"
            aria-label={labels.clear}
            title={labels.clear}
            onClick={() => {
              chosen.set([])
              focusInput()
            }}
          >
            <Icon icon={iconX} size="small" />
          </button>
        ) : null}
        <span data-ui="relation-caret" class="fd-relation-caret" aria-hidden="true">
          <Icon icon={iconChevronDown} size="small" />
        </span>
      </div>
      {open() ? (
        <div data-ui="relation-menu" class="fd-relation-menu" id={`${islandId}-relation-menu`}>
          <div
            data-ui="relation-options"
            class="fd-relation-options"
            id={`${islandId}-relation-options`}
            role="listbox"
            aria-label={config.ariaLabel}
            aria-multiselectable="true"
            aria-busy={loading() ? 'true' : undefined}
          >
            {manager?.searchInDropdown && loading() ? (
              <p data-ui="relation-empty" class="fd-relation-empty" role="status">
                {labels.loading}
              </p>
            ) : manager?.searchInDropdown && error() ? (
              <p data-ui="relation-empty" class="fd-relation-empty" role="alert">
                {error()}
              </p>
            ) : tagOptions().length ? (
              each(
                tagOptions().map((entry, index) => ({ entry, index })),
                ({ entry }) => entry.value,
                ({ entry, index }) => (
                  <button
                    data-ui="relation-option"
                    class="fd-relation-option"
                    id={optionId(index)}
                    type="button"
                    role="option"
                    tabindex="-1"
                    data-active={String(index === active())}
                    aria-selected="false"
                    onMousedown={(event: Event) => event.preventDefault()}
                    onClick={() => choose(entry.value, entry.label, entry.description)}
                  >
                    <span>{entry.label}</span>
                    {entry.description ? <small>{entry.description}</small> : null}
                  </button>
                ),
              )
            ) : (
              <p data-ui="relation-empty" class="fd-relation-empty">
                {labels.noRecords}
              </p>
            )}
          </div>
          {canCreate() || manager ? (
            <footer data-ui="relation-footer" class="fd-relation-footer">
              {canCreate() ? (
                <button
                  data-ui="action"
                  class="fd-action"
                  data-variant="tertiary"
                  type="button"
                  tabindex="-1"
                  disabled={disabled() || creating()}
                  onMousedown={(event: Event) => event.preventDefault()}
                  onClick={createTyped}
                >
                  {query().trim() && labels.createNamed
                    ? labels.createNamed.replace('{query}', query().trim())
                    : labels.create}
                </button>
              ) : null}
              {manager?.listFunction ? (
                <button
                  data-ui="action"
                  class="fd-action"
                  data-variant="tertiary"
                  type="button"
                  tabindex="-1"
                  onMousedown={(event: Event) => event.preventDefault()}
                  onClick={openDialog}
                >
                  {labels.more}
                </button>
              ) : null}
            </footer>
          ) : null}
          {createFeedback()}
        </div>
      ) : null}
      {dialog() ? dialogView() : null}
    </div>
  )

  return {
    getSelectedValues: () => [...chosen()],
    view: () =>
      tags ? (
        tagsView()
      ) : (
        <div
          data-ui="relation-select"
          class="fd-relation-select"
          role="group"
          aria-label={config.ariaLabel}
          onKeydown={handleKeydown}
        >
          {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: the off-tab native control preserves form submission and constraint validation while the adjacent trigger is the accessible interactive control. */}
          <select
            data-ui="relation-native"
            class="fd-relation-native"
            name={config.name}
            required={config.required === true}
            disabled={disabled()}
            tabindex="-1"
            aria-hidden="true"
            onInvalid={handleInvalid}
          >
            <option value="" selected={!chosen().length} />
            {multiple ? (
              chosen().length ? (
                <option value={chosen().join(',')} selected>
                  {chosen().map(labelOf).join(', ')}
                </option>
              ) : null
            ) : (
              each(
                options().filter((entry) => string(entry.value)),
                (entry) => entry.value,
                (entry) => (
                  <option value={entry.value} selected={string(entry.value) === selected()}>
                    {entry.label}
                  </option>
                ),
              )
            )}
          </select>
          <button
            data-ui="relation-trigger"
            class="fd-relation-trigger"
            id={config.triggerId}
            aria-invalid={config.invalid === true ? 'true' : undefined}
            aria-describedby={config.describedBy || undefined}
            data-empty={String(!chosen().length)}
            type="button"
            role={multiple ? undefined : 'combobox'}
            aria-haspopup="listbox"
            aria-label={multiple ? config.ariaLabel : undefined}
            aria-labelledby={multiple ? undefined : `${islandId}-relation-label`}
            aria-expanded={String(open())}
            aria-controls={multiple ? `${islandId}-relation-menu` : `${islandId}-relation-options`}
            disabled={disabled()}
            onClick={(event) => {
              if (open()) closePicker()
              else open.set(true)
              if (open() && manager?.searchInDropdown) void loadRows()
              // Opening is the start of a search: typing goes straight to the filter.
              const group = (event.currentTarget as HTMLElement | null)?.parentElement
              if (open() && typeof group?.querySelector === 'function')
                queueMicrotask(() => group.querySelector<HTMLElement>('[data-ui="relation-search"]')?.focus())
            }}
          >
            <span data-ui="relation-value" class="fd-relation-value">
              {multiple ? labels.choose : selectedLabel()}
            </span>
            <span data-ui="relation-caret" class="fd-relation-caret" aria-hidden="true">
              <Icon icon={iconChevronDown} size="small" />
            </span>
          </button>
          {/* A select-only combobox and its listbox are named by the field; the combobox text is the value a screen reader announces. */}
          {multiple ? null : (
            <span id={`${islandId}-relation-label`} hidden>
              {config.ariaLabel}
            </span>
          )}
          {multiple && chosen().length ? (
            <ul data-ui="relation-chips" class="fd-relation-chips" aria-label={labels.chosen}>
              {each(
                chosen(),
                (value) => value,
                (value) => (
                  <li data-ui="relation-chip" class="fd-relation-chip">
                    <span>{labelOf(value)}</span>
                    <button
                      data-ui="relation-chip-clear"
                      class="fd-relation-chip-clear"
                      type="button"
                      aria-label={`${labels.clear}: ${labelOf(value)}`}
                      title={labels.clear}
                      disabled={disabled()}
                      onClick={() => unchoose(value)}
                    >
                      <Icon icon={iconX} size="small" />
                    </button>
                  </li>
                ),
              )}
            </ul>
          ) : null}
          {open() ? (
            <div
              data-ui="relation-menu"
              class="fd-relation-menu"
              id={`${islandId}-relation-menu`}
              role="group"
              aria-label={config.ariaLabel}
            >
              <div data-ui="relation-search-field" class="fd-relation-search-field">
                <span data-ui="relation-search-icon" class="fd-relation-search-icon" aria-hidden="true">
                  <Icon icon={iconSearch} size="small" />
                </span>
                <input
                  data-ui="relation-search"
                  class="fd-relation-search"
                  type="search"
                  value={query()}
                  autocomplete="off"
                  placeholder={labels.search}
                  aria-label={labels.search}
                  aria-controls={`${islandId}-relation-options`}
                  aria-activedescendant={activeId()}
                  onInput={(event) => {
                    active.set(0)
                    if (manager?.searchInDropdown) searchManager(event)
                    else if (event.currentTarget instanceof HTMLInputElement)
                      setQuery(event.currentTarget.value)
                  }}
                  onKeydown={searchKeydown}
                />
              </div>
              <div
                data-ui="relation-options"
                class="fd-relation-options"
                id={`${islandId}-relation-options`}
                role="listbox"
                aria-labelledby={multiple ? undefined : `${islandId}-relation-label`}
                aria-busy={loading() ? 'true' : undefined}
              >
                {manager?.searchInDropdown && loading() ? (
                  <p data-ui="relation-empty" class="fd-relation-empty" role="status">
                    {labels.loading}
                  </p>
                ) : manager?.searchInDropdown && error() ? (
                  <div>
                    <p data-ui="relation-empty" class="fd-relation-empty" role="alert">
                      {error()}
                    </p>
                    <button
                      data-ui="action"
                      class="fd-action"
                      data-variant="tertiary"
                      type="button"
                      onClick={() => void loadRows()}
                    >
                      {labels.retry}
                    </button>
                  </div>
                ) : filteredOptions().length ? (
                  each(
                    filteredOptions().map((entry, index) => ({ entry, index })),
                    ({ entry }) => entry.value,
                    ({ entry, index }) => (
                      <button
                        data-ui="relation-option"
                        class="fd-relation-option"
                        id={optionId(index)}
                        type="button"
                        role="option"
                        data-active={String(!multiple && index === active())}
                        data-selected={String(isChosen(entry.value))}
                        aria-selected={String(isChosen(entry.value))}
                        onClick={() => choose(entry.value, entry.label, entry.description)}
                      >
                        <span>{entry.label}</span>
                        {entry.description ? <small>{entry.description}</small> : null}
                        {isChosen(entry.value) && <Icon icon={iconCheck} size="small" tone="muted" />}
                      </button>
                    ),
                  )
                ) : (
                  <p data-ui="relation-empty" class="fd-relation-empty">
                    {labels.noRecords}
                  </p>
                )}
              </div>
              {manager || callbacks.onCreate ? (
                <footer data-ui="relation-footer" class="fd-relation-footer">
                  {createOffered() ? (
                    <button
                      data-ui="action"
                      class="fd-action"
                      data-variant="tertiary"
                      id={createId}
                      type="button"
                      tabindex="-1"
                      data-active={String(active() >= filteredOptions().length)}
                      disabled={disabled() || creating()}
                      onMousedown={(event: Event) => event.preventDefault()}
                      onClick={createTyped}
                    >
                      {labels.createNamed
                        ? labels.createNamed.replace('{query}', query().trim())
                        : labels.create}
                    </button>
                  ) : null}
                  {manager ? (
                    <button
                      data-ui="action"
                      class="fd-action"
                      data-variant="tertiary"
                      type="button"
                      onClick={openDialog}
                    >
                      {labels.more}
                    </button>
                  ) : null}
                  {callbacks.onCreate && (multiple || !labels.createNamed) ? (
                    <button
                      data-ui="action"
                      class="fd-action"
                      data-variant="tertiary"
                      type="button"
                      disabled={disabled() || creating()}
                      onClick={createWithCallback}
                    >
                      {labels.create}
                    </button>
                  ) : null}
                </footer>
              ) : null}
              {createFeedback()}
            </div>
          ) : null}
          {dialog() ? dialogView() : null}
        </div>
      ),
    // The hidden native select stands in for a real one — including firing
    // `change` for whatever the host page already listens for there (a state
    // recomputed off another field's selection, say). Skip the effect's own
    // eager first run: nothing has changed yet, only settled onto its initial value.
    // The dispatch itself waits a microtask: firing it synchronously, still
    // inside the signal write that is choosing this very value, let a listener
    // that reacts by re-rendering (and so disposing and re-mounting this same
    // island) re-enter this instance's own `choose()` while it was still on the
    // stack — deferring runs it only once the choice has fully settled.
    mount: ({ root, lifetime }) => {
      host = typeof HTMLElement !== 'undefined' && root instanceof HTMLElement ? root : null
      if (typeof Element !== 'undefined' && root instanceof Element) {
        const form = root.closest('form')
        ;(form ?? root).addEventListener(
          'reset',
          (event) => {
            const target = event.target
            if (
              target !== form &&
              (!(target instanceof Element) ||
                ![...root.querySelectorAll('[data-ui="relation-native"]')].some(
                  (native) =>
                    native instanceof HTMLSelectElement &&
                    native.name === config.name &&
                    target.contains(native),
                ))
            )
              return
            queueMicrotask(() => {
              if (!disposed && !lifetime.aborted && !event.defaultPrevented)
                chosen.set(
                  multiple
                    ? array<unknown>(config.values).map(string).filter(Boolean)
                    : [string(config.value)].filter(Boolean),
                )
            })
          },
          { signal: lifetime, capture: true },
        )
      }
      const bindings = Object.entries(manager?.listInputFields ?? {})
      if (bindings.length) {
        const form = (root as unknown as Element).closest('form')
        readListInput = () => ({
          ...manager?.listInput,
          ...Object.fromEntries(
            bindings.map(([key, name]) => {
              const control = form?.elements.namedItem(name)
              return [key, control && 'value' in control ? string(control.value) : '']
            }),
          ),
        })
        const dependencyValues = () => bindings.map(([key]) => string(readListInput()[key]))
        let previous = dependencyValues()
        dependenciesReady.set(previous.every(Boolean))
        const changed = () => {
          const next = dependencyValues()
          if (next.every((value, index) => value === previous[index])) return
          previous = next
          activeRequest?.abort()
          activeRequest = null
          resolveRequest?.abort()
          clearTimeout(searchTimer)
          loading.set(false)
          error.set('')
          setQuery('')
          closePicker()
          dialog.set(false)
          rows.set([])
          dropdownRows.set(null)
          options.set([])
          chosen.set([])
          dependenciesReady.set(next.every(Boolean))
        }
        form?.addEventListener('change', changed, { signal: lifetime })
        form?.addEventListener('input', changed, { signal: lifetime })
      }
      if (unresolved.length && manager?.resolveParam) {
        const request = new AbortController()
        resolveRequest = request
        lifetime.addEventListener('abort', () => request.abort(), { once: true })
        void Promise.all(
          unresolved.map(async (id) => {
            const value = await callApi(
              manager.listFunction,
              { ...readListInput(), [manager.resolveParam!]: id, [manager.limitParam ?? 'limit']: 1 },
              request.signal,
              manager.requestQuery,
            )
            return array<RelationRow>(value).find((row) => rowId(row) === id)
          }),
        )
          .then((results) => {
            if (disposed || request.signal.aborted) return
            const byId = new Map(
              results.filter((row): row is RelationRow => !!row).map((row) => [rowId(row), row]),
            )
            options.set(
              options().map((option) => {
                if (!unresolved.includes(option.value)) return option
                const row = byId.get(option.value)
                return {
                  value: option.value,
                  label: row ? rowLabel(row) : labels.noRecords,
                  description: row ? rowDescription(row) : null,
                }
              }),
            )
          })
          .catch(() => {
            if (!disposed && !request.signal.aborted) error.set(labels.loadError)
          })
      }
      let first = true
      const stop = effect(() => {
        const values = chosen()
        if (first) {
          first = false
          return
        }
        queueMicrotask(() => {
          if (disposed || lifetime.aborted) return
          const native = [...root.querySelectorAll('[data-ui="relation-native"]')][0]
          // HTMLElement, not Element: the island root is always one, and every DOM the picker runs in has it.
          const triggerHook = tags ? '[data-ui="relation-input"]' : '[data-ui="relation-trigger"]'
          const trigger = root instanceof HTMLElement ? root.querySelector<HTMLElement>(triggerHook) : null
          const field = root instanceof HTMLElement ? root.parentElement : null
          if (native instanceof HTMLSelectElement)
            native.dispatchEvent(new Event('change', { bubbles: true }))
          if (!lifetime.aborted) callbacks.onChange?.([...values])
          // A tag picker keeps its input focused for the next choice, as a single picker keeps its trigger.
          if ((!multiple || tags) && !open() && !dialog() && !disabled()) {
            const restore = () => {
              // A native record may replace this island while reconciling its selected
              // value. Resolve only inside the same connected field, never a new page.
              const current = trigger?.isConnected
                ? trigger
                : field?.isConnected && trigger?.id
                  ? [...field.querySelectorAll<HTMLElement>(triggerHook)].find(
                      (node) => node.id === trigger.id,
                    )
                  : null
              if (current && !current.hasAttribute('disabled'))
                restoreRelationSelectionFocus<Element>(current, document.activeElement, document.body, popup)
            }
            restore()
            if (trigger && !trigger.isConnected) requestAnimationFrame(restore)
          }
        })
      })
      lifetime.addEventListener('abort', stop)
      // Keep the popup in its island's DOM (form, theme and focus ownership),
      // while the browser's top layer escapes any ancestor Surface clipping.
      let popup: HTMLElement | null = null
      let frame = 0
      const position = () => {
        if (disposed || lifetime.aborted || !open() || !popup?.isConnected) return
        // A tag picker's menu hangs from its whole control box, chips included.
        const trigger = [
          ...root.querySelectorAll('[data-ui="relation-trigger"], [data-ui="relation-control"]'),
        ][0]
        if (!(trigger instanceof HTMLElement)) return
        const style = getComputedStyle(popup)
        const viewport = window.visualViewport
        popup.style.width = `${trigger.getBoundingClientRect().width}px`
        popup.style.maxHeight = ''
        const box = popup.getBoundingClientRect()
        const placement = relationMenuPlacement({
          anchor: trigger.getBoundingClientRect(),
          width: box.width,
          height: box.height,
          viewport: {
            left: viewport?.offsetLeft ?? 0,
            top: viewport?.offsetTop ?? 0,
            width: viewport?.width ?? window.innerWidth,
            height: viewport?.height ?? window.innerHeight,
          },
          gap: parseFloat(style.scrollMarginTop),
          inset: parseFloat(style.scrollMarginInlineStart),
          rtl: getComputedStyle(trigger).direction === 'rtl',
        })
        popup.style.left = `${placement.left}px`
        popup.style.top = `${placement.top}px`
        popup.style.width = `${placement.width}px`
        popup.style.maxHeight = `${placement.maxHeight}px`
      }
      const schedule = () => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(position)
      }
      const stopPopup = effect(() => {
        const expanded = open()
        filteredOptions()
        loading()
        error()
        queueMicrotask(() => {
          if (disposed || lifetime.aborted) return
          if (!expanded) {
            if (popup?.isConnected && popup.matches(':popover-open')) popup.hidePopover()
            popup = null
            return
          }
          const menu = [...root.querySelectorAll('[data-ui="relation-menu"]')][0]
          if (!(menu instanceof HTMLElement) || typeof menu.showPopover !== 'function') return
          const firstOpen = popup !== menu
          popup = menu
          menu.setAttribute('popover', 'manual')
          if (!menu.matches(':popover-open')) menu.showPopover()
          position()
          if (firstOpen) menu.querySelector<HTMLElement>('[data-ui="relation-search"]')?.focus()
        })
      })
      const cleanupPopup = () => {
        stopPopup()
        cancelAnimationFrame(frame)
        if (popup?.isConnected && popup.matches(':popover-open')) popup.hidePopover()
        popup = null
      }
      lifetime.addEventListener('abort', cleanupPopup, { once: true })
      window.addEventListener('resize', schedule, { signal: lifetime })
      window.addEventListener('scroll', schedule, { capture: true, signal: lifetime })
      window.visualViewport?.addEventListener('resize', schedule, { signal: lifetime })
      window.visualViewport?.addEventListener('scroll', schedule, { signal: lifetime })
      document.addEventListener(
        'focusout',
        (event) => {
          if (
            !open() ||
            !(root instanceof Node) ||
            !(event.target instanceof Node) ||
            !root.contains(event.target)
          )
            return
          const next = event.relatedTarget
          if (next instanceof Node && !root.contains(next)) closePicker()
        },
        { signal: lifetime },
      )
      // The inline dropdown isn't a <details> — nothing in the shared
      // `attachDesignSystemInteractions` outside-click delegator sees it, so it
      // closes itself the same way every other popup does. The dialog already
      // closes on its own backdrop click.
      document.addEventListener(
        'click',
        (event) => {
          if (!open()) return
          const target = event.target
          if (target instanceof Node && (root as unknown as Node).contains(target)) return
          closePicker()
        },
        { signal: lifetime },
      )
    },
    dispose: () => {
      disposed = true
      clearTimeout(searchTimer)
      activeRequest?.abort()
      resolveRequest?.abort()
    },
  }
}

export const relationSelect = (props: IslandProps): IslandController =>
  createRelationSelectView(props as RelationSelectIslandProps)
