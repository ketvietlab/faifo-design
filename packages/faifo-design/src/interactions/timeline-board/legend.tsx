// Kept apart from the board, so a static page that draws only the legend does not carry the island.
import { each, type RenderResult as TemplateResult } from '../../renderer.ts'

export type TimelineBoardTone = 'neutral' | 'info' | 'positive' | 'warning' | 'danger'
/** `solid` is filled, `outline` is dashed on the panel, `hatched` is striped. */
export type TimelineBoardAppearance = 'solid' | 'outline' | 'hatched'

export type TimelineBoardLegendItem = {
  label: string
  tone?: TimelineBoardTone
  appearance?: TimelineBoardAppearance
}

export type TimelineBoardLegendProps = {
  /** The accessible name of the list. */
  label: string
  items: readonly TimelineBoardLegendItem[]
}

/** Names what the bars of a board look like. */
export const TimelineBoardLegend = (props: TimelineBoardLegendProps): TemplateResult => (
  <ul data-ui="timeline-board-legend" class="fd-timeline-board-legend" aria-label={props.label}>
    {each(
      props.items,
      (item) => item.label,
      (item) => (
        <li data-ui="timeline-board-key" class="fd-timeline-board-key">
          <span
            data-ui="timeline-board-swatch"
            class="fd-timeline-board-swatch"
            data-tone={item.tone ?? 'neutral'}
            data-appearance={item.appearance ?? 'solid'}
            aria-hidden="true"
          />
          {item.label}
        </li>
      ),
    )}
  </ul>
)
