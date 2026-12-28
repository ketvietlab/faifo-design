import type { RenderResult as TemplateResult } from '../../renderer.ts'
import { Skeleton } from '../skeleton/index.tsx'
import { gridLoadingLabel } from './labels.ts'

/** The server's stand-in until the grid draws itself: a frame of loading lines. */
export const FaifoGridPlaceholder = (props: { label?: string; rows?: number }): TemplateResult => (
  <div data-ui="fg-placeholder" class="fd-fg-placeholder" aria-busy="true">
    <Skeleton
      label={props.label ?? gridLoadingLabel}
      lines={Math.max(2, Math.min(12, Math.trunc(props.rows ?? 4)))}
    />
  </div>
)
