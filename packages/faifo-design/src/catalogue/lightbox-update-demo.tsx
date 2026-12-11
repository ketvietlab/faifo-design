import type { IslandController, IslandProps } from '@faifoapp/ketjs-view'
import { lightboxDemoConfig } from '../interactions/lightbox/demo.ts'
import { createLightbox, type LightboxItem } from '../interactions/lightbox/index.tsx'
import { Stack } from '../layouts/index.tsx'
import { Button } from '../primitives/actions.tsx'

export const lightboxUpdateDemo = (props: IslandProps): IslandController => {
  const { items, labels } = lightboxDemoConfig
  const [, back, detail] = items
  let timer: ReturnType<typeof setTimeout> | undefined
  const viewer = createLightbox(labels, String(props.id), (index) => {
    if (index === null) clearTimeout(timer)
  })
  const preview = (next: readonly LightboxItem[], trigger: EventTarget | null) => {
    clearTimeout(timer)
    viewer.open(items, 1, trigger)
    timer = setTimeout(() => viewer.update(next), 8000)
  }

  return {
    view: () => (
      <div>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const trigger = (event as SubmitEvent).submitter
            if (!(trigger instanceof HTMLButtonElement)) return
            const scenario = trigger?.value
            preview(scenario === 'first' ? [back, detail] : scenario === 'current' ? [detail] : [], trigger)
          }}
        >
          <Stack gap="compact">
            <Button type="submit" value="first" label="Open and remove the first image" />
            <Button type="submit" value="current" label="Open and remove the current image" />
            <Button type="submit" value="all" label="Open and remove all images" />
          </Stack>
        </form>
        {viewer.layer()}
      </div>
    ),
    mount: ({ lifetime }) => {
      viewer.attach(lifetime)
      lifetime.addEventListener('abort', () => clearTimeout(timer), { once: true })
    },
  }
}
