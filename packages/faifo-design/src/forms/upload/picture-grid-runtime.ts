const gridSelector = '[data-ui="picture-grid"]'
const itemSelector = '[data-ui="picture-grid-item"]'
const pickerSelector = '[data-ui="picture-grid-add"] input[type="file"]'

export const matchesPictureAccept = (file: Pick<File, 'name' | 'type'>, accept: string): boolean => {
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  const rules = accept
    .toLowerCase()
    .split(',')
    .map((rule) => rule.trim())
    .filter(Boolean)
  return (
    rules.length === 0 ||
    rules.some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule)
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
      return type === rule
    })
  )
}

/** Why a selected or dropped file was not taken. */
export type UploadRejection = 'type' | 'size' | 'limit'

const tooLarge = (file: { size?: number }, maxFileSize: number | undefined): boolean =>
  maxFileSize !== undefined && Number.isFinite(maxFileSize) && (file.size ?? 0) > maxFileSize

export const pictureSelectionError = (
  files: readonly (Pick<File, 'name' | 'type'> & { size?: number })[],
  accept: string,
  remaining: number,
  multiple: boolean,
  maxFileSize?: number,
): UploadRejection | null => {
  if (files.length > Math.min(remaining, multiple ? Infinity : 1)) return 'limit'
  if (files.some((file) => !matchesPictureAccept(file, accept))) return 'type'
  return files.some((file) => tooLarge(file, maxFileSize)) ? 'size' : null
}

export type UploadSelectionRules = {
  /** The `accept` list of the picker; empty takes every type. */
  accept?: string
  /** How many more files fit; omitted means no limit. */
  remaining?: number
  /** False takes at most one file. */
  multiple?: boolean
  /** The largest file size in bytes; omitted means no limit. */
  maxFileSize?: number
}

/**
 * Sorts one selection or drop file by file, in the order it was given: a file of a type `accept`
 * does not list is rejected as `type`, one larger than `maxFileSize` as `size`, and a valid file
 * once `remaining` (or one, without `multiple`) are taken as `limit`.
 */
export function sortUploadFiles<T extends Pick<File, 'name' | 'type'> & { size?: number }>(
  files: readonly T[],
  rules: UploadSelectionRules = {},
): { accepted: T[]; rejected: { file: T; reason: UploadRejection }[] } {
  const remaining = rules.remaining ?? Infinity
  const capacity = Math.max(0, Math.min(remaining, rules.multiple === false ? 1 : Infinity))
  const accepted: T[] = []
  const rejected: { file: T; reason: UploadRejection }[] = []
  for (const file of files) {
    const reason: UploadRejection | null = !matchesPictureAccept(file, rules.accept ?? '')
      ? 'type'
      : tooLarge(file, rules.maxFileSize)
        ? 'size'
        : accepted.length >= capacity
          ? 'limit'
          : null
    if (reason) rejected.push({ file, reason })
    else accepted.push(file)
  }
  return { accepted, rejected }
}

/** A FileList of these files, for a native picker that keeps only part of a selection. */
export function uploadFileList(files: readonly File[]): FileList {
  const Transfer = (globalThis as { DataTransfer?: typeof DataTransfer }).DataTransfer
  if (!Transfer) return files as unknown as FileList
  const transfer = new Transfer()
  for (const file of files) transfer.items.add(file)
  return transfer.files
}

export const droppedPictures = (event: DragEvent): boolean =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files')

export const gridPicker = (grid: Element): HTMLInputElement | null => grid.querySelector(pickerSelector)

export function showPictureSelectionError(input: HTMLInputElement, message: string): void {
  // A picture grid holds its message line; a plain upload holds it beside the input.
  const error = (input.closest(gridSelector) ?? input.parentElement)?.querySelector(
    '[data-ui="picture-grid-validation"], [data-ui="upload-validation"]',
  )
  if (!error) return
  if (error.textContent !== message) error.textContent = message
  if (message) input.setAttribute('aria-invalid', 'true')
  else if (!input.hasAttribute('data-field-invalid')) input.removeAttribute('aria-invalid')
}

export function updatePictureWithFocus(row: Element, opener: HTMLElement, update: () => unknown): void {
  const grid = row.closest(gridSelector)
  const doc = opener.ownerDocument
  const shouldRestore = row.contains(doc.activeElement)
  const next = row.nextElementSibling
  const previous = row.previousElementSibling
  const outcome = update()
  void Promise.resolve(outcome).then(
    () => {
      if (!grid || !shouldRestore) return
      doc.defaultView?.requestAnimationFrame(() => {
        if (!grid.isConnected || row.isConnected) return
        // A host confirmation or another action may already have moved focus.
        if (doc.activeElement && doc.activeElement !== doc.body) return
        const add = gridPicker(grid)
        const suggested = [next, previous].find(
          (element) => element?.matches(itemSelector) && element.isConnected,
        )
        const action = suggested?.querySelector<HTMLElement>('button:not(:disabled)')
        if (action) action.focus()
        else if (add && !add.disabled) add.focus()
        else (grid as HTMLElement).focus()
      })
    },
    () => {},
  )
}

export function openPicturePreview(grid: Element, opener: HTMLElement, src: string, name: string): void {
  const dialog = grid.querySelector<HTMLDialogElement>('[data-ui="picture-grid-preview"]')
  const title = dialog?.querySelector('[data-ui="modal-title"]')
  const picture = dialog?.querySelector('img')
  if (!dialog || !title || !picture || dialog.open) return
  title.textContent = name
  picture.src = src
  // The dialog title conveys the image's name once, without a duplicate alt announcement.
  dialog.showModal()
  dialog.querySelector<HTMLElement>('[data-ui="modal-close"]')?.focus()
  dialog.addEventListener(
    'close',
    () => {
      picture.removeAttribute('src')
      if (opener.isConnected) opener.focus()
    },
    { once: true },
  )
}

/** `ids` with `id` moved to `index` of the new order (clamped), or null when nothing moves. */
export const movedPictureIds = (ids: readonly string[], id: string, index: number): string[] | null => {
  const from = ids.indexOf(id)
  if (from < 0) return null
  const to = Math.max(0, Math.min(ids.length - 1, index))
  if (to === from) return null
  const next = ids.filter((each) => each !== id)
  next.splice(to, 0, id)
  return next
}

/** Where a picture dropped beside `target` lands in the new order. */
export const droppedPictureIndex = (
  ids: readonly string[],
  id: string,
  target: string,
  before: boolean,
): number => {
  const at = ids.filter((each) => each !== id).indexOf(target)
  return before ? at : at + 1
}

/**
 * Where a Move handle's key sends its picture: one place back or forward, or to either end. Left
 * and right follow the reading direction; up and down always mean back and forward.
 */
export const steppedPictureIndex = (
  key: string,
  from: number,
  count: number,
  rtl: boolean,
): number | null => {
  const back = rtl ? 'ArrowRight' : 'ArrowLeft'
  const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
  if (key === back || key === 'ArrowUp') return from - 1
  if (key === forward || key === 'ArrowDown') return from + 1
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}

export const rightToLeft = (grid: Element): boolean =>
  grid.ownerDocument?.defaultView?.getComputedStyle?.(grid).direction === 'rtl'

/**
 * A drag from a Move handle: the handle captures the pointer, the picture under it is marked
 * `data-drop="before|after"` and the dragged one `data-moving`. Releasing beside another picture
 * calls `drop` with that picture's id and side; releasing elsewhere, Escape or a cancelled pointer
 * moves nothing. Crossing the gap between two pictures keeps the last mark.
 */
export function dragPicture(
  grid: HTMLElement,
  row: HTMLElement,
  handle: HTMLElement,
  start: PointerEvent,
  drop: (target: string, before: boolean) => void,
): void {
  const doc = handle.ownerDocument
  const rtl = rightToLeft(grid)
  let target: { row: HTMLElement; before: boolean } | null = null
  const mark = (next: { row: HTMLElement; before: boolean } | null): void => {
    if (target && target.row !== next?.row) target.row.removeAttribute('data-drop')
    target = next
    if (target) target.row.setAttribute('data-drop', target.before ? 'before' : 'after')
  }
  const move = (event: PointerEvent): void => {
    if (event.pointerId !== start.pointerId) return
    const under = doc.elementFromPoint(event.clientX, event.clientY)
    if (!under || under.closest(gridSelector) !== grid) {
      mark(null)
      return
    }
    const over = under.closest<HTMLElement>(itemSelector)
    if (!over) return
    if (over === row) {
      mark(null)
      return
    }
    const rect = over.getBoundingClientRect()
    const leading = event.clientX < rect.left + rect.width / 2
    mark({ row: over, before: rtl ? !leading : leading })
  }
  const finish = (dropped: boolean): void => {
    handle.removeEventListener('pointermove', move as EventListener)
    handle.removeEventListener('pointerup', release as EventListener)
    handle.removeEventListener('pointercancel', cancel as EventListener)
    handle.removeEventListener('keydown', onEscape as EventListener)
    if (handle.hasPointerCapture?.(start.pointerId)) handle.releasePointerCapture(start.pointerId)
    row.removeAttribute('data-moving')
    grid.removeAttribute('data-reordering')
    const chosen = target
    mark(null)
    const id = chosen?.row.getAttribute('data-picture-id')
    if (dropped && chosen && id) drop(id, chosen.before)
  }
  const release = (event: PointerEvent): void => {
    if (event.pointerId === start.pointerId) finish(true)
  }
  const cancel = (event: PointerEvent): void => {
    if (event.pointerId === start.pointerId) finish(false)
  }
  const onEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    finish(false)
  }
  handle.setPointerCapture?.(start.pointerId)
  row.setAttribute('data-moving', 'true')
  grid.setAttribute('data-reordering', 'true')
  handle.addEventListener('pointermove', move as EventListener)
  handle.addEventListener('pointerup', release as EventListener)
  handle.addEventListener('pointercancel', cancel as EventListener)
  handle.addEventListener('keydown', onEscape as EventListener)
}

/**
 * After the host publishes the new order, the moved picture's Move handle keeps focus (moving its
 * card drops focus in a browser) and the grid announces where it landed.
 */
export function settleMovedPicture(grid: Element, id: string, message: string, update: () => unknown): void {
  const doc = grid.ownerDocument
  void Promise.resolve(update()).then(
    () => {
      doc.defaultView?.requestAnimationFrame(() => {
        if (!grid.isConnected) return
        const row = Array.from(grid.querySelectorAll(itemSelector)).find(
          (element) => element.getAttribute('data-picture-id') === id,
        )
        const handle = row?.querySelector<HTMLElement>('[data-picture-action="move"] > button')
        const active = doc.activeElement
        if (handle && handle !== active && (!active || active === doc.body || !active.isConnected))
          handle.focus()
        const status = grid.querySelector('[data-picture-announcement]')
        if (status) status.textContent = message
      })
    },
    () => {},
  )
}
