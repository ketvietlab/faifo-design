import { signal } from '@faifoapp/ketjs-view'
import type { IslandController, IslandProps } from '@faifoapp/ketjs-view'
import { DropZone } from '../forms/upload/index.tsx'
import type { DropZonePictureItem, DropZoneRejectedFile } from '../forms/upload/index.tsx'
import { lightboxDemoConfig } from '../interactions/lightbox/demo.ts'
import { Notice } from '../primitives/feedback/index.tsx'

const [front, back, detail] = lightboxDemoConfig.items
const sample: readonly DropZonePictureItem[] = [
  { id: 'front', name: 'Jacket front.jpg', thumbnailSrc: front.src, status: 'done' },
  {
    id: 'back',
    name: 'Jacket back with detachable hood and adjustable storm cuffs.jpg',
    thumbnailSrc: back.src,
    status: 'uploading',
    progress: 42,
    disabledActions: ['replace', 'remove', 'move'],
  },
  { id: 'detail', name: 'Collar detail.jpg', thumbnailSrc: detail.src, status: 'uploading' },
  { id: 'zip', name: 'Side zip.jpg', status: 'error', error: 'Connection interrupted. Try again.' },
]

const rejectionReasons: Record<DropZoneRejectedFile['reason'], string> = {
  type: 'not a PNG or JPEG image',
  size: 'larger than 2 MB',
  limit: 'over the limit of four pictures',
}

/** One line per file the partial gallery left out, in the order they were chosen. */
const rejectionMessage = (rejected: readonly DropZoneRejectedFile[]): string =>
  rejected.map(({ file, reason }) => `${file.name}: ${rejectionReasons[reason]}.`).join(' ')

export const pictureGridDemo = (props: IslandProps): IslandController => {
  const id = String(props.id)
  if (props.readOnly === true) {
    return {
      view: () => (
        <DropZone
          id={id}
          name={id}
          label="Read-only gallery"
          variant="picture-grid"
          items={sample.slice(0, 1)}
          readOnly
        />
      ),
    }
  }
  const partial = props.partial === true
  const cover = props.cover === true ? 'cover' : undefined
  const compact = props.compact === true ? 'compact' : undefined
  const items = signal<readonly DropZonePictureItem[]>(props.empty || partial ? [] : sample)
  const rejected = signal<readonly DropZoneRejectedFile[]>([])
  const localUrls = new Map<string, string>()
  const replaceId = `${id}-replace`
  let replacing: string | null = null
  let nextId = 0

  const release = (id: string) => {
    const url = localUrls.get(id)
    if (url) URL.revokeObjectURL(url)
    localUrls.delete(id)
  }

  const localPicture = (id: string, file: File): DropZonePictureItem => {
    release(id)
    const url = URL.createObjectURL(file)
    localUrls.set(id, url)
    return { id, name: file.name, thumbnailSrc: url, status: 'done' }
  }

  return {
    view: () => (
      <div>
        <DropZone
          id={id}
          name={id}
          label={
            compact
              ? 'Compact add tile gallery'
              : cover
                ? props.empty
                  ? 'Empty cover gallery'
                  : 'Cover gallery'
                : partial
                  ? 'Partial gallery'
                  : props.empty
                    ? 'Empty gallery'
                    : 'Product gallery'
          }
          variant="picture-grid"
          pictureLayout={cover}
          addTile={compact}
          items={items()}
          multiple
          maxItems={partial ? 4 : 6}
          accept={partial ? 'image/png,image/jpeg' : undefined}
          maxFileSize={partial ? 2 * 1024 * 1024 : undefined}
          partial={partial}
          onRejected={partial ? (files) => rejected.set(files) : undefined}
          onFiles={(files) =>
            items.set([...items(), ...files.map((file) => localPicture(`local-${++nextId}`, file))])
          }
          onReplace={(item) => {
            replacing = item.id
            document.getElementById(replaceId)?.click()
          }}
          onReorder={(ids) => {
            const byId = new Map(items().map((item) => [item.id, item]))
            items.set(ids.flatMap((id) => byId.get(id) ?? []))
          }}
          onRemove={(item) => {
            release(item.id)
            items.set(items().filter(({ id }) => id !== item.id))
          }}
          onRetry={(item) =>
            items.set(
              items().map((current) =>
                current.id === item.id
                  ? { ...current, status: 'done', error: undefined, thumbnailSrc: detail.src }
                  : current,
              ),
            )
          }
          help={
            partial
              ? 'Choose or drop PNG or JPEG images up to 2 MB, four at most. Valid files are added; the rest are listed. Changes stay in this demo.'
              : 'Choose or drop images. Up to six files. Changes stay in this demo.'
          }
        />
        {rejected().length > 0 && (
          <Notice
            tone="warning"
            title={
              rejected().length === 1 ? 'One file was not added' : `${rejected().length} files were not added`
            }
            message={rejectionMessage(rejected())}
          />
        )}
        <input
          id={replaceId}
          type="file"
          accept="image/*"
          hidden
          onChange={(event: Event) => {
            const input = event.currentTarget as HTMLInputElement
            const file = input.files?.[0]
            const currentId = replacing
            input.value = ''
            replacing = null
            if (!file?.type.startsWith('image/') || !currentId) return
            items.set(items().map((item) => (item.id === currentId ? localPicture(currentId, file) : item)))
          }}
        />
      </div>
    ),
    mount: ({ lifetime }) =>
      lifetime.addEventListener(
        'abort',
        () => {
          for (const id of localUrls.keys()) release(id)
        },
        { once: true },
      ),
  }
}

export const disabledPictureGridDemo = () => (
  <DropZone
    id="catalogue-gallery-disabled"
    name="disabled-gallery"
    label="Disabled gallery"
    variant="picture-grid"
    items={sample.slice(0, 1)}
    disabled
    onReplace={() => {}}
    onRemove={() => {}}
  />
)
