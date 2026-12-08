import {
  pictureSelectionError,
  showPictureSelectionError,
  sortUploadFiles,
  uploadFileList,
} from './picture-grid-runtime.ts'
import type { UploadRejection } from './picture-grid-runtime.ts'

/** A file a partial selection or drop left out, and why. */
export type DropZoneRejectedFile = { file: File; reason: UploadRejection }

export type UploadTakeOptions = {
  accept: string
  remaining: number
  multiple: boolean
  maxFileSize?: number
  partial: boolean
  labels: { limit: string; invalidType: string; tooLarge: string; skipped: string }
  onRejected?: (rejected: DropZoneRejectedFile[]) => void
}

/**
 * The files of a selection or drop the upload takes, or null when it takes none. Without
 * `partial` one invalid file refuses the batch; with it each invalid file is left out and reported.
 */
export function takeUploadFiles(
  input: HTMLInputElement,
  files: File[],
  options: UploadTakeOptions,
): File[] | null {
  const { accept, remaining, multiple, maxFileSize, labels } = options
  if (!options.partial) {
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
    rejected.length && !options.onRejected
      ? labels.skipped.replaceAll('{count}', String(rejected.length))
      : '',
  )
  options.onRejected?.(rejected)
  return accepted.length ? accepted : null
}

const rejectedPickerInputs = new WeakSet<HTMLInputElement>()
/** The files the input event took, so the change event that follows does not sort them again. */
const takenPickerFiles = new WeakMap<HTMLInputElement, File[]>()
/** A drop forwarded to the native picker as input and change events, already sorted. */
const forwardedPickerInputs = new WeakSet<HTMLInputElement>()

/**
 * The input and change handlers of a native file picker that sorts each batch before form
 * listeners see it. With `onFiles` the picker clears and hands over the taken files; without it the
 * input keeps only the taken files for native submission.
 */
export function uploadPickerHandlers(
  take: (input: HTMLInputElement, files: File[]) => File[] | null,
  onFiles?: (files: File[]) => void,
): { onInput: (event: Event) => void; onChange: (event: Event) => void } {
  return {
    onInput: (event) => {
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
      if (onFiles) event.stopPropagation()
      else if (accepted.length < files.length) input.files = uploadFileList(accepted)
    },
    onChange: (event) => {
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
      } else if (onFiles) {
        input.value = ''
        event.stopPropagation()
        onFiles(accepted)
      } else if (accepted.length < files.length) input.files = uploadFileList(accepted)
    },
  }
}

/** Puts dropped files the upload took into its native picker and lets form listeners see them. */
export function forwardDroppedFiles(input: HTMLInputElement, accepted: File[], dropped: FileList): void {
  input.files = accepted.length === dropped.length ? dropped : uploadFileList(accepted)
  forwardedPickerInputs.add(input)
  try {
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  } finally {
    forwardedPickerInputs.delete(input)
  }
}
