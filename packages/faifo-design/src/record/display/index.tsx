import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import { Avatar, Badge } from '../../primitives/status/index.tsx'
import type { Tone } from '../../primitives/status/index.tsx'

export const HOOKS = [
  'description-list',
  'key-value',
  'key-value-label',
  'key-value-value',
  'person',
  'person-body',
  'avatar-group',
  'status',
] as const

export type KeyValueProps = {
  label: JSXChild
  value: JSXChild
  emptyLabel?: string
  /** A long value, an address or a note: in a grid list it takes the whole row. */
  long?: boolean
}
export const KeyValue = (props: KeyValueProps): TemplateResult => (
  <div data-ui="key-value" class="fd-key-value" data-long={props.long ? 'true' : null}>
    <dt data-ui="key-value-label" class="fd-key-value-label">
      {props.label}
    </dt>
    <dd data-ui="key-value-value" class="fd-key-value-value">
      {props.value ?? props.emptyLabel ?? '—'}
    </dd>
  </div>
)

/**
 * `layout="strip"` lays the pairs out in one row divided by hairlines, the
 * metadata strip of Faifo Design visual contract L7 (due date, SLA, owner under a record title).
 * It has no box around it; `columns` applies to the grid layout only.
 * `columns="auto"` fits as many 12rem columns as the list's own width holds, at most four:
 * the facts of a wide record page fill the row instead of leaving half of it empty.
 * `narrowColumns={2}` keeps short facts in two columns under 34rem, where a list otherwise
 * stacks them in one; mark an item `long` to give it the row. A one-column list stays one.
 */
export const DescriptionList = (props: {
  label?: string
  items: readonly (KeyValueProps & { id: string })[]
  columns?: 1 | 2 | 3 | 'auto'
  narrowColumns?: 2
  layout?: 'grid' | 'strip'
}): TemplateResult => (
  <dl
    data-ui="description-list"
    class="fd-description-list"
    aria-label={props.label}
    data-columns={String(props.columns ?? 2)}
    data-narrow-columns={props.narrowColumns ? String(props.narrowColumns) : null}
    data-layout={props.layout === 'strip' ? 'strip' : null}
  >
    {each(
      props.items,
      (item) => item.id,
      (item) => (
        <KeyValue {...item} />
      ),
    )}
  </dl>
)

export type PersonProps = {
  name: string
  detail?: JSXChild
  href?: string
  size?: 'small' | 'default' | 'large'
}
export const Person = (props: PersonProps): TemplateResult => (
  <span data-ui="person" class="fd-person" data-pattern="person">
    <Avatar name={props.name} size={props.size} />
    <span data-ui="person-body" class="fd-person-body">
      {props.href ? <a href={props.href}>{props.name}</a> : <strong>{props.name}</strong>}
      {props.detail !== undefined && <small>{props.detail}</small>}
    </span>
  </span>
)

export const AvatarGroup = (props: {
  label: string
  people: readonly { id: string; name: string }[]
  max?: number
}): TemplateResult => {
  const visible = props.people.slice(0, props.max ?? 4)
  const remaining = props.people.length - visible.length
  return (
    <span data-ui="avatar-group" class="fd-avatar-group" role="group" aria-label={props.label}>
      {each(
        visible,
        (person) => person.id,
        (person) => (
          <Avatar name={person.name} />
        ),
      )}
      {remaining > 0 && (
        <span role="img" aria-label={`${remaining} more people`} title={`${remaining} more people`}>
          +{String(remaining)}
        </span>
      )}
    </span>
  )
}

export const Status = (props: { label: string; tone?: Tone; detail?: string }): TemplateResult => (
  <span data-ui="status" class="fd-status" title={props.detail}>
    <Badge label={props.label} tone={props.tone} />
  </span>
)
