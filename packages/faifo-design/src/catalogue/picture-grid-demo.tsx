import { signal } from '@ketvietlab/ketjs-view'
import type { IslandController, IslandProps } from '@ketvietlab/ketjs-view'
import { DropZone } from '../forms/upload/index.tsx'
import type { DropZonePictureItem } from '../forms/upload/index.tsx'
import { lightboxDemoConfig } from '../interactions/lightbox/demo.ts'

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
  const items = signal<readonly DropZonePictureItem[]>(props.empty ? [] : sample)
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
          label={props.empty ? 'Empty gallery' : 'Product gallery'}
          variant="picture-grid"
          items={items()}
          multiple
          maxItems={6}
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
          help="Choose or drop images. Up to six files. Changes stay in this demo."
        />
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
