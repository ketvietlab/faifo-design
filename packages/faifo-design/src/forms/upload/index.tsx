import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { describedBy, FieldFrame, issueFor } from '../shared.tsx'
import type { FieldIssue } from '../shared.tsx'
import { droppedPictures } from './picture-grid-runtime.ts'
import { pictureGridControl, uploadLabels } from './picture-grid.tsx'
import type { DropZonePictureGridProps } from './picture-grid.tsx'
import { forwardDroppedFiles, takeUploadFiles, uploadPickerHandlers } from './upload-picker.ts'

export type {
  DropZonePictureAction,
  DropZonePictureItem,
  DropZonePictureLabels,
  DropZoneRejectedFile,
  UploadRejection,
  UploadSelectionRules,
} from './picture-grid.tsx'
export { sortUploadFiles } from './picture-grid.tsx'

export const HOOKS = [
  'file-upload',
  'drop-zone',
  'upload-preview',
  'upload-caption',
  'upload-status',
  'upload-validation',
  'picture-grid',
  'picture-grid-items',
  'picture-grid-item',
  'picture-grid-thumbnail',
  'picture-grid-name',
  'picture-grid-actions',
  'picture-grid-status',
  'picture-grid-add',
  'picture-grid-validation',
  'picture-grid-preview',
  'image-drop-zone',
  'image-drop-preview',
  'image-drop-actions',
  'image-drop-picker',
  'image-drop-help',
  'image-drop-error',
] as const

export type FileUploadProps = {
  id: string
  name: string
  label: string
  accept?: string
  multiple?: boolean
  required?: boolean
  disabled?: boolean
  help?: string | null
  error?: string | null
  issues?: readonly FieldIssue[]
  status?: JSXChild
  span?: 'half' | 'full'
  /**
   * The id of the form the native input submits with, when that form is not the element around
   * it: a picker shown inside one form (a record page's save) that sends its own command.
   */
  form?: string
}

export type DropZoneProps = FileUploadProps &
  DropZonePictureGridProps & {
    variant?: 'picture-grid'
    /** null reserves a square image frame before an image is selected. */
    preview?: { src: string; alt: string } | null
    /** The application drag runtime owns this state and upload transport. */
    dragging?: boolean
  }

/**
 * The handlers of a plain `partial` DropZone. A selection arrives through the input and change
 * events. The frame takes a drop itself: a browser refuses several files dropped on a picker
 * without `multiple` before the input sees them, so the frame sorts the drop the same way.
 */
const partialPicker = (props: DropZoneProps) => {
  const labels = uploadLabels(props.labels)
  const remaining =
    props.maxItems !== undefined && Number.isFinite(props.maxItems)
      ? Math.max(0, Math.floor(props.maxItems))
      : Infinity
  const take = (input: HTMLInputElement, files: File[]) =>
    takeUploadFiles(input, files, {
      accept: props.accept ?? '',
      remaining,
      multiple: props.multiple === true,
      maxFileSize: props.maxFileSize,
      partial: true,
      labels,
      onRejected: props.onRejected,
    })
  const picker = (zone: Element) => zone.querySelector<HTMLInputElement>('input[type="file"]')
  return {
    ...uploadPickerHandlers(take, props.onFiles),
    onDragOver: (event: DragEvent) => {
      if (!droppedPictures(event)) return
      event.preventDefault()
      const input = picker(event.currentTarget as Element)
      if (event.dataTransfer) event.dataTransfer.dropEffect = !input || input.disabled ? 'none' : 'copy'
    },
    onDrop: (event: DragEvent) => {
      if (!droppedPictures(event)) return
      event.preventDefault()
      const input = picker(event.currentTarget as Element)
      const fileList = event.dataTransfer?.files
      if (!input || input.disabled || !fileList?.length) return
      const accepted = take(input, Array.from(fileList))
      if (!accepted) return
      if (props.onFiles) props.onFiles(accepted)
      else forwardDroppedFiles(input, accepted, fileList)
    },
  }
}

const uploadControl = (props: DropZoneProps, error: string | null, drop: boolean): TemplateResult => {
  const partial = drop && props.partial === true
  const picker = partial ? partialPicker(props) : null
  const validationId = `${props.id}-selection-error`
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the native input inside stays the keyboard and assistive control; the frame only takes pointer drops for a partial DropZone.
    <div
      data-ui={drop ? 'drop-zone' : 'file-upload'}
      class={drop ? 'fd-drop-zone' : 'fd-file-upload'}
      data-preview={drop && props.preview !== undefined ? 'true' : null}
      data-drag={drop && props.dragging ? 'true' : null}
      data-disabled={props.disabled ? 'true' : null}
      onDragOver={picker?.onDragOver}
      onDrop={picker?.onDrop}
    >
      {drop && props.preview && (
        <img
          data-ui="upload-preview"
          class="fd-upload-preview"
          src={props.preview.src}
          alt={props.preview.alt}
        />
      )}
      {drop && (
        <span data-ui="upload-caption" class="fd-upload-caption" aria-hidden="true">
          {props.label}
        </span>
      )}
      <input
        data-ui="field-control"
        class="fd-field-control"
        id={props.id}
        type="file"
        name={props.name}
        form={props.form}
        accept={props.accept}
        multiple={props.multiple === true}
        required={props.required === true}
        disabled={props.disabled === true}
        aria-invalid={error ? 'true' : null}
        aria-describedby={
          [
            describedBy(props.id, props.help, error),
            partial ? validationId : null,
            props.status !== undefined ? `${props.id}-status` : null,
          ]
            .filter(Boolean)
            .join(' ') || null
        }
        data-field-invalid={partial && error ? 'true' : null}
        onInput={picker?.onInput}
        onChange={picker?.onChange}
      />
      {props.status !== undefined && (
        <div data-ui="upload-status" class="fd-upload-status" id={`${props.id}-status`}>
          {props.status}
        </div>
      )}
      {partial && (
        <div data-ui="upload-validation" class="fd-upload-validation" id={validationId} role="alert" />
      )}
    </div>
  )
}

const renderUpload = (props: DropZoneProps, drop: boolean): TemplateResult => {
  const error = props.error ?? issueFor(props.issues, props.name)
  const pictureGrid = drop && props.variant === 'picture-grid'
  // A read-only picture grid renders no native picker, so the label cannot point at one: it names the grid.
  const labelGroup = pictureGrid && props.readOnly === true
  return (
    <FieldFrame
      {...props}
      group={labelGroup || undefined}
      labelHidden={drop && !pictureGrid}
      kind={pictureGrid ? 'picture-grid' : drop ? 'drop-zone' : 'file-upload'}
      error={error}
      control={pictureGrid ? pictureGridControl(props, error) : uploadControl(props, error, drop)}
    />
  )
}

export const FileUpload = (props: FileUploadProps): TemplateResult => renderUpload(props, false)
export const DropZone = (props: DropZoneProps): TemplateResult => renderUpload(props, true)

/** Image-only upload surface. The record adapter owns commands and file events;
 * this component owns the thumbnail, hidden native picker and inline actions. */
export const ImageDropZone = (props: {
  label: string
  viewer?: JSXChild | null
  picker?: JSXChild
  actions?: JSXChild
  help?: string | null
  error?: string | null
  busy?: boolean
  dragging?: boolean
}): TemplateResult => (
  <div
    data-ui="image-drop-zone"
    class="fd-image-drop-zone"
    role="group"
    aria-label={props.label}
    aria-busy={props.busy ? 'true' : undefined}
    data-drag={props.dragging ? 'true' : null}
  >
    <div data-ui="image-drop-preview" class="fd-image-drop-preview">
      {props.viewer ?? <span>{props.label}</span>}
    </div>
    {(props.picker || props.actions) && (
      <div data-ui="image-drop-actions" class="fd-image-drop-actions">
        {props.picker}
        {props.actions}
      </div>
    )}
    {props.help && (
      <small data-ui="image-drop-help" class="fd-image-drop-help">
        {props.help}
      </small>
    )}
    {props.error && (
      <small data-ui="image-drop-error" class="fd-image-drop-error" role="alert">
        {props.error}
      </small>
    )}
  </div>
)
