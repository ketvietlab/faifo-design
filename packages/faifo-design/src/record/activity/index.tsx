import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import { EmptyState, LoadingState, Notice } from '../../primitives/feedback/index.tsx'
import { Person } from '../display/index.tsx'

export const HOOKS = [
  'activity-timeline',
  'activity-item',
  'activity-marker',
  'audit-log',
  'audit-item',
  // Planned activities: markup that an application island renders.
  'activity-record',
  'activity-head',
  'activity-title',
  'activity-schedule-trigger',
  'activity-schedule',
  'activity-field',
  'activity-schedule-actions',
  'activity-attachment',
  'activity-submit',
  'activity-schedule-close',
  'activity-error',
  'activity-list',
  'activity-loading',
  'activity-empty',
  'activity-item-head',
  'activity-item-title',
  'activity-type-name',
  'activity-state',
  'activity-item-note',
  'activity-meta',
  'activity-attachments',
  'activity-actions',
  'activity-action-trigger',
  'activity-action-field',
  'activity-action-label',
  'activity-complete',
  'activity-reschedule',
  'activity-cancel',
  'activity-indicator',
  'activity-indicator-icon',
  'activity-indicator-count',
] as const

export type ActivityItem = {
  id: string
  actor: string
  actorDetail?: string
  action: JSXChild
  datetime: string
  timeLabel: string
  detail?: JSXChild
  redacted?: boolean
}

type FeedProps = {
  label: string
  items: readonly ActivityItem[]
  loading?: boolean
  loadingLabel?: string
  emptyTitle?: string
  emptyMessage?: string
  error?: string | null
  redactedLabel?: string
}

const state = (props: FeedProps): TemplateResult | null => {
  if (props.loading) return <LoadingState label={props.loadingLabel ?? 'Loading activity'} />
  if (props.error) return <Notice title="Activity unavailable" message={props.error} tone="danger" />
  if (!props.items.length)
    return (
      <EmptyState
        title={props.emptyTitle ?? 'No activity'}
        message={props.emptyMessage ?? 'Nothing has happened yet.'}
      />
    )
  return null
}

type TimelineProps = FeedProps & {
  /** `card` draws each entry as a tinted card with an accent edge. */
  surface?: 'card'
}

export const ActivityTimeline = (props: TimelineProps): TemplateResult => {
  const placeholder = state(props)
  if (placeholder) return placeholder
  return (
    <ol
      data-ui="activity-timeline"
      class="fd-activity-timeline"
      data-surface={props.surface ?? null}
      aria-label={props.label}
    >
      {each(
        props.items,
        (item) => item.id,
        (item) => (
          <li data-ui="activity-item" class="fd-activity-item">
            <span data-ui="activity-marker" class="fd-activity-marker" aria-hidden="true" />
            <div>
              <Person name={item.actor} detail={item.actorDetail} size="small" />
              <p>{item.redacted ? (props.redactedLabel ?? 'Details redacted') : item.action}</p>
              {item.detail !== undefined && !item.redacted && <div>{item.detail}</div>}
              <time datetime={item.datetime}>{item.timeLabel}</time>
            </div>
          </li>
        ),
      )}
    </ol>
  )
}

export const AuditLog = (props: FeedProps): TemplateResult => {
  const placeholder = state(props)
  if (placeholder) return placeholder
  return (
    <ol data-ui="audit-log" class="fd-audit-log" aria-label={props.label}>
      {each(
        props.items,
        (item) => item.id,
        (item) => (
          <li data-ui="audit-item" class="fd-audit-item">
            <time datetime={item.datetime}>{item.timeLabel}</time>
            <strong>{item.actor}</strong>
            <span>{item.redacted ? (props.redactedLabel ?? 'Change redacted') : item.action}</span>
          </li>
        ),
      )}
    </ol>
  )
}
