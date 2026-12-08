import { each, type RenderResult as TemplateResult } from '../../renderer.ts'
import { Spinner } from '../../interactions/spinner/index.tsx'
import { ModalSheet } from '../../patterns/modal-sheet/index.tsx'
import { IconButton } from '../../primitives/actions/index.tsx'
import { Icon } from '../../primitives/icon/index.tsx'
import type { IconName } from '../../primitives/icon/index.tsx'
import { Progress } from '../../primitives/progress/index.tsx'
import { describedBy } from '../shared.tsx'
import type { FileUploadProps } from './index.tsx'
import {
  dragPicture,
  droppedPictureIndex,
  droppedPictures,
  gridPicker,
  movedPictureIds,
  openPicturePreview,
  pictureSelectionError,
  rightToLeft,
  settleMovedPicture,
  showPictureSelectionError,
  sortUploadFiles,
  steppedPictureIndex,
  updatePictureWithFocus,
  uploadFileList,
} from './picture-grid-runtime.ts'
import type { UploadRejection } from './picture-grid-runtime.ts'

export type { UploadRejection, UploadSelectionRules } from './picture-grid-runtime.ts'
export { sortUploadFiles } from './picture-grid-runtime.ts'

/** A file a partial selection or drop left out, and why. */
export type DropZoneRejectedFile = { file: File; reason: UploadRejection }

export type DropZonePictureAction = 'preview' | 'move' | 'replace' | 'remove' | 'retry'

export type DropZonePictureItem = {
  id: string
  name: string
  thumbnailSrc?: string
  previewSrc?: string
  status?: 'uploading' | 'done' | 'error'
  progress?: number
  error?: string
  disabledActions?: readonly DropZonePictureAction[]
}

export type DropZonePictureLabels = {
  add: string
  full: string
  limit: string
  invalidType: string
  /** Shown when a file is larger than `maxFileSize`. */
  tooLarge: string
  /**
   * Shown by a `partial` grid without `onRejected` when it left files out; accepts `{count}`.
   */
  skipped: string
  /** Item labels accept a `{name}` placeholder. */
  preview: string
  move: string
  /** Announced after a move; accepts `{name}`, `{position}` and `{count}`. */
  moved: string
  replace: string
  remove: string
  retry: string
  uploading: string
  pending: string
  done: string
  failed: string
  close: string
}

const defaultLabels: DropZonePictureLabels = {
  add: 'Add images',
  full: 'Image limit reached',
  limit: 'Choose fewer images to stay within the limit.',
  invalidType: 'Choose a supported image format.',
  tooLarge: 'Choose smaller images.',
  skipped: '{count} files were not added.',
  preview: 'Preview {name}',
  move: 'Move {name}',
  moved: '{name} moved to position {position} of {count}',
  replace: 'Replace {name}',
  remove: 'Remove {name}',
  retry: 'Retry {name}',
  uploading: 'Uploading {name}',
  pending: 'Uploading…',
  done: 'Uploaded',
  failed: 'Upload failed',
  close: 'Close preview',
}

export type DropZonePictureGridProps = {
  items?: readonly DropZonePictureItem[]
  maxItems?: number
  /** The largest file size in bytes that a selection or drop may hold. */
  maxFileSize?: number
  /**
   * Takes the valid files of a selection or drop, in the order given, and leaves out each file of
   * a type `accept` does not list, larger than `maxFileSize` or beyond `maxItems`, instead of
   * refusing the whole batch. `accept` still filters the system file picker.
   */
  partial?: boolean
  /**
   * Called by a `partial` grid once for every selection or drop, before `onFiles`, with the files
   * it left out and why, in the order given; the array is empty when it took every file. The host
   * reports them, such as in a Notice that names each file. Without it the grid shows the
   * `skipped` label.
   */
  onRejected?: (rejected: DropZoneRejectedFile[]) => void
  labels?: Partial<DropZonePictureLabels>
  onFiles?: (files: File[]) => void
  onPreview?: (item: DropZonePictureItem, trigger: HTMLButtonElement) => void
  onReplace?: (item: DropZonePictureItem) => void
  onRemove?: (item: DropZonePictureItem) => void | Promise<void>
  onRetry?: (item: DropZonePictureItem) => void
  /**
   * Draws a Move handle beside Preview on every picture once there are two. Dragging the handle,
   * or its arrow, Home and End keys, calls this with every item id in the new order and the moved
   * item. Return a promise that resolves after the new `items` are published, so the handle keeps
   * focus and the move is announced.
   */
  onReorder?: (ids: string[], item: DropZonePictureItem) => void | Promise<void>
  /**
   * Shows the pictures without the add tile or drop target, for a viewer who may not add any.
   * Unlike `disabled`, each picture keeps the actions the host passes (preview, remove).
   */
  readOnly?: boolean
}

type PictureGridProps = FileUploadProps & DropZonePictureGridProps & { dragging?: boolean }

const itemLabel = (template: string, name: string): string =>
  template.includes('{name}') ? template.replaceAll('{name}', () => name) : `${template} ${name}`

const actionIcons: Record<DropZonePictureAction, IconName> = {
  preview: 'eye',
  move: 'grip-vertical',
  replace: 'redo-2',
  remove: 'trash-2',
  retry: 'refresh-cw',
}

const itemActions: readonly DropZonePictureAction[] = ['preview', 'move', 'replace', 'remove', 'retry']
const rejectedPickerInputs = new WeakSet<HTMLInputElement>()
/** The files the input event took, so the change event that follows does not sort them again. */
const takenPickerFiles = new WeakMap<HTMLInputElement, File[]>()
/** A drop the grid forwards to its native picker as input and change events, already sorted. */
const forwardedPickerInputs = new WeakSet<HTMLInputElement>()

const previewSource = (item: DropZonePictureItem): string => item.previewSrc || item.thumbnailSrc || ''

const pictureStatus = (item: DropZonePictureItem, labels: DropZonePictureLabels): TemplateResult => {
  const uploading = item.status === 'uploading'
  const label = itemLabel(labels.uploading, item.name)
  const percent =
    item.progress !== undefined && Number.isFinite(item.progress)
      ? Math.round(Math.min(100, Math.max(0, item.progress)))
      : null
  const statusText =
    item.status === 'error' ? item.error || labels.failed : item.status === 'done' ? labels.done : ''
  return (
    <div data-ui="picture-grid-status">
      <span role="status" aria-atomic="true">
        {statusText && (
          <>
            <span data-ui="visually-hidden">{`${item.name}: `}</span>
            {statusText}
          </>
        )}
        {uploading && <span data-ui="visually-hidden">{label}</span>}
      </span>
      {uploading &&
        (percent === null ? (
          <span role="progressbar" aria-label={label}>
            <Spinner label={label} size="small" decorative />
            <span aria-hidden="true">{labels.pending}</span>
          </span>
        ) : (
          <>
            <Progress value={percent} label={label} showValue={false} size="small" />
            <span aria-hidden="true">{`${percent}%`}</span>
          </>
        ))}
    </div>
  )
}

export function pictureGridControl(props: PictureGridProps, fieldError: string | null): TemplateResult {
  const items = props.items ?? []
  const labels = { ...defaultLabels, ...props.labels }
  const maximum =
    props.maxItems !== undefined && Number.isFinite(props.maxItems)
      ? Math.max(0, Math.floor(props.maxItems))
      : Infinity
  const remaining = Math.max(0, maximum - items.length)
  const full = remaining === 0
  const adding = props.readOnly !== true
  const accept = props.accept ?? 'image/*'
  const multiple = props.multiple === true
  const validationId = `${props.id}-selection-error`
  const pickerDescription = [
    describedBy(props.id, props.help, fieldError),
    validationId,
    props.status !== undefined ? `${props.id}-status` : null,
    full ? `${props.id}-limit` : null,
  ]
    .filter(Boolean)
    .join(' ')
  const previewId = `${props.id}-preview`
  const actions = {
    preview: props.onPreview,
    replace: props.onReplace,
    remove: props.onRemove,
    retry: props.onRetry,
  }
  const actionAvailable = (item: DropZonePictureItem, action: DropZonePictureAction): boolean => {
    if (action === 'preview') return Boolean(actions.preview || previewSource(item))
    if (action === 'move') return Boolean(props.onReorder) && items.length > 1
    return Boolean(actions[action]) && (action !== 'retry' || item.status === 'error')
  }
  const actionDisabled = (item: DropZonePictureItem, action: DropZonePictureAction): boolean =>
    props.disabled === true ||
    !actionAvailable(item, action) ||
    item.disabledActions?.includes(action) === true

  const ids = items.map(({ id }) => id)
  const reorder = (grid: Element, item: DropZonePictureItem, index: number): void => {
    const next = movedPictureIds(ids, item.id, index)
    const onReorder = props.onReorder
    if (!next || !onReorder) return
    const message = labels.moved
      .replaceAll('{name}', () => item.name)
      .replaceAll('{position}', String(next.indexOf(item.id) + 1))
      .replaceAll('{count}', String(next.length))
    settleMovedPicture(grid, item.id, message, () => onReorder(next, item))
  }
  /** The picture whose enabled Move handle an event started on, if any. */
  const moveHandle = (event: Event) => {
    const button = (event.target as Element | null)?.closest('button')
    const grid = event.currentTarget as HTMLElement
    if (!button || button.disabled || button.closest('[data-ui="picture-grid"]') !== grid) return null
    if (button.parentElement?.getAttribute('data-picture-action') !== 'move') return null
    const row = button.closest<HTMLElement>('[data-picture-id]')
    const item = row && items.find(({ id }) => id === row.getAttribute('data-picture-id'))
    if (!row || !item || actionDisabled(item, 'move')) return null
    return { grid, row, button, item }
  }

  const maxFileSize = props.maxFileSize
  /** The files of a selection or drop the grid takes, or null when it takes none. */
  const take = (input: HTMLInputElement, files: File[]): File[] | null => {
    if (props.partial !== true) {
      const error = pictureSelectionError(files, accept, remaining, multiple, maxFileSize)
      showPictureSelectionError(
        input,
        error === 'limit'
          ? labels.limit
          : error === 'type'
            ? labels.invalidType
            : error === 'size'
              ? labels.tooLarge
              : '',
      )
      return error === null ? files : null
    }
    const { accepted, rejected } = sortUploadFiles(files, { accept, remaining, multiple, maxFileSize })
    showPictureSelectionError(
      input,
      rejected.length && !props.onRejected
        ? labels.skipped.replaceAll('{count}', String(rejected.length))
        : '',
    )
    props.onRejected?.(rejected)
    return accepted.length ? accepted : null
  }

  return (
    // The click delegate answers only native, keyboard-operable buttons; the key delegate moves a
    // picture from its Move handle.
    <div
      data-ui="picture-grid"
      data-drag={props.dragging && adding && !props.disabled && !full ? 'true' : null}
      data-disabled={props.disabled ? 'true' : null}
      role="group"
      aria-label={adding ? props.label : null}
      aria-labelledby={adding ? null : `${props.id}-label`}
      tabindex={-1}
      onClick={(event: Event) => {
        const target = event.target as Element | null
        const button = target?.closest('button')
        const grid = event.currentTarget as HTMLElement
        if (!button || button.disabled || button.closest('[data-ui="picture-grid"]') !== grid) return
        if (button.matches('[data-ui="modal-close"], [data-ui="modal-backdrop"]')) {
          button.closest('dialog')?.close()
          return
        }
        const row = button.closest<HTMLElement>('[data-picture-id]')
        const item = row && items.find(({ id }) => id === row.getAttribute('data-picture-id'))
        const action = itemActions.find(
          (key) => button.parentElement?.getAttribute('data-picture-action') === key,
        )
        if (!row || !item || !action || action === 'move' || actionDisabled(item, action)) return
        if (action === 'preview') {
          if (actions.preview) actions.preview(item, button)
          else openPicturePreview(grid, button, previewSource(item), item.name)
        } else if (action === 'remove' && actions.remove) {
          const remove = actions.remove
          updatePictureWithFocus(row, button, () => remove(item))
        } else if (action === 'retry' && actions.retry) {
          const retry = actions.retry
          updatePictureWithFocus(row, button, () => {
            // The host can remove the focused retry button as soon as the upload restarts.
            if (button.ownerDocument.activeElement === button) row.focus()
            return retry(item)
          })
        } else if (action === 'replace') actions.replace?.(item)
      }}
      onPointerDown={(event: PointerEvent) => {
        if (event.button !== 0) return
        const handle = moveHandle(event)
        if (!handle) return
        const { grid, row, button, item } = handle
        event.preventDefault()
        button.focus()
        dragPicture(grid, row, button, event, (target, before) =>
          reorder(grid, item, droppedPictureIndex(ids, item.id, target, before)),
        )
      }}
      onKeyDown={(event: KeyboardEvent) => {
        const handle = moveHandle(event)
        if (!handle || handle.grid.getAttribute('data-reordering') !== null) return
        const index = steppedPictureIndex(
          event.key,
          ids.indexOf(handle.item.id),
          ids.length,
          rightToLeft(handle.grid),
        )
        if (index === null) return
        event.preventDefault()
        reorder(handle.grid, handle.item, index)
      }}
      // A picture is never dragged as a file: dropped on the Add tile it would upload a copy.
      onDragStart={(event: DragEvent) => event.preventDefault()}
      onDragOver={(event: DragEvent) => {
        if (!droppedPictures(event)) return
        event.preventDefault()
        const grid = event.currentTarget as HTMLElement
        if (!adding) {
          if (event.dataTransfer) event.dataTransfer.dropEffect = 'none'
          return
        }
        if (event.dataTransfer) event.dataTransfer.dropEffect = props.disabled || full ? 'none' : 'copy'
        if (!props.disabled && !full) grid.setAttribute('data-drag', 'true')
      }}
      onDragLeave={(event: DragEvent) => {
        const grid = event.currentTarget as HTMLElement
        if (!grid.contains(event.relatedTarget as Node | null)) grid.removeAttribute('data-drag')
      }}
      onDrop={(event: DragEvent) => {
        if (!droppedPictures(event)) return
        event.preventDefault()
        const grid = event.currentTarget as HTMLElement
        grid.removeAttribute('data-drag')
        const input = gridPicker(grid)
        const fileList = event.dataTransfer?.files
        if (!input || input.disabled || !fileList?.length) return
        const files = Array.from(fileList)
        const accepted = take(input, files)
        if (!accepted) return
        if (props.onFiles) props.onFiles(accepted)
        else {
          input.files = accepted.length === files.length ? fileList : uploadFileList(accepted)
          forwardedPickerInputs.add(input)
          try {
            input.dispatchEvent(new Event('input', { bubbles: true }))
            input.dispatchEvent(new Event('change', { bubbles: true }))
          } finally {
            forwardedPickerInputs.delete(input)
          }
        }
      }}
    >
      {/* biome-ignore lint/a11y/noRedundantRoles: Preserve the list role when Safari drops it for list-style: none. */}
      <ul data-ui="picture-grid-items" role="list">
        {each(
          items,
          (item) => item.id,
          (item) => (
            <li
              data-ui="picture-grid-item"
              data-picture-id={item.id}
              data-status={item.status ?? 'done'}
              tabindex={-1}
            >
              <div data-ui="picture-grid-thumbnail">
                {item.thumbnailSrc || item.previewSrc ? (
                  <img
                    src={item.thumbnailSrc || item.previewSrc}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable="false"
                  />
                ) : (
                  <Icon name="image" size="large" />
                )}
              </div>
              <span data-ui="picture-grid-name" title={item.name}>
                {item.name}
              </span>
              {pictureStatus(item, labels)}
              {itemActions.some((action) => actionAvailable(item, action)) && (
                <div data-ui="picture-grid-actions">
                  {itemActions
                    .filter((action) => actionAvailable(item, action))
                    .map((action) => (
                      <span data-picture-action={action}>
                        <IconButton
                          icon={<Icon name={actionIcons[action]} size="small" />}
                          label={itemLabel(labels[action], item.name)}
                          size="compact"
                          tone={action === 'remove' ? 'danger' : 'default'}
                          controls={action === 'preview' && !actions.preview ? previewId : undefined}
                          disabled={actionDisabled(item, action)}
                        />
                      </span>
                    ))}
                </div>
              )}
            </li>
          ),
        )}
        {adding && (
          <li data-ui="picture-grid-add" data-full={full ? 'true' : null}>
            <Icon name="plus" size="large" />
            <span aria-hidden="true">{labels.add}</span>
            {full && <small id={`${props.id}-limit`}>{labels.full}</small>}
            <input
              data-ui="field-control"
              id={props.id}
              type="file"
              name={props.name}
              form={props.form}
              accept={accept}
              multiple={multiple}
              required={props.required === true && items.length === 0}
              disabled={props.disabled === true}
              aria-label={`${labels.add} · ${props.label}`}
              aria-disabled={full ? 'true' : null}
              aria-invalid={fieldError ? 'true' : null}
              data-field-invalid={fieldError ? 'true' : null}
              aria-describedby={pickerDescription}
              onClick={(event: Event) => {
                if (full) event.preventDefault()
              }}
              onInput={(event: Event) => {
                const input = event.currentTarget as HTMLInputElement
                if (forwardedPickerInputs.has(input)) return
                rejectedPickerInputs.delete(input)
                takenPickerFiles.delete(input)
                const files = Array.from(input.files ?? [])
                if (!files.length || input.disabled) return
                // The browser dispatches input before change. Validate before form listeners see the batch.
                const accepted = take(input, files)
                if (!accepted) {
                  rejectedPickerInputs.add(input)
                  input.value = ''
                  event.stopPropagation()
                  return
                }
                takenPickerFiles.set(input, accepted)
                if (props.onFiles) event.stopPropagation()
                else if (accepted.length < files.length) input.files = uploadFileList(accepted)
              }}
              onChange={(event: Event) => {
                const input = event.currentTarget as HTMLInputElement
                if (forwardedPickerInputs.has(input)) return
                const files = Array.from(input.files ?? [])
                const taken = takenPickerFiles.get(input)
                takenPickerFiles.delete(input)
                if (rejectedPickerInputs.delete(input) && !files.length) {
                  event.stopPropagation()
                  return
                }
                if (!files.length || input.disabled) return
                const accepted = taken ?? take(input, files)
                if (!accepted) {
                  input.value = ''
                  event.stopPropagation()
                } else if (props.onFiles) {
                  input.value = ''
                  event.stopPropagation()
                  props.onFiles(accepted)
                } else if (accepted.length < files.length) input.files = uploadFileList(accepted)
              }}
            />
          </li>
        )}
      </ul>
      {props.status !== undefined && (
        <div data-ui="upload-status" id={`${props.id}-status`}>
          {props.status}
        </div>
      )}
      <div data-ui="picture-grid-validation" id={validationId} role="alert" />
      {props.onReorder && <span data-ui="visually-hidden" role="status" data-picture-announcement />}
      {!actions.preview && items.some(previewSource) && (
        <dialog data-ui="picture-grid-preview" aria-labelledby={`${previewId}-title`}>
          <ModalSheet
            id={previewId}
            title={props.label}
            closeLabel={labels.close}
            body={<img alt="" />}
            mode="client"
            presentation="dialog"
            dialogSemantics="parent"
          />
        </dialog>
      )}
    </div>
  )
}
