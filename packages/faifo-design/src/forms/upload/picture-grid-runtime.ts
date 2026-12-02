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

export const pictureSelectionError = (
  files: readonly Pick<File, 'name' | 'type'>[],
  accept: string,
  remaining: number,
  multiple: boolean,
): 'limit' | 'type' | null => {
  if (files.length > Math.min(remaining, multiple ? Infinity : 1)) return 'limit'
  return files.some((file) => !matchesPictureAccept(file, accept)) ? 'type' : null
}

export const droppedPictures = (event: DragEvent): boolean =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files')

export const gridPicker = (grid: Element): HTMLInputElement | null => grid.querySelector(pickerSelector)

export function showPictureSelectionError(input: HTMLInputElement, message: string): void {
  const error = input.closest(gridSelector)?.querySelector('[data-ui="picture-grid-validation"]')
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
