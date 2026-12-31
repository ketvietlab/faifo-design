import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { pageIdentityContent, type PageIdentityKind } from '../page-shell.tsx'

export const HOOKS = [
  'record-page',
  'record-page-context',
  'record-page-header',
  'record-page-title-row',
  'record-page-heading',
  'record-page-back',
  'record-page-title',
  'record-page-subline',
  'record-page-status',
  'record-page-actions',
  'record-page-meta',
  'record-page-path',
  'record-page-controller',
  'record-page-navigation',
  'record-page-layout',
  'record-page-body',
  'record-page-aside',
  'record-page-placeholder',
] as const

export type RecordPageLoadingSlot = 'status' | 'actions' | 'meta' | 'path'

/** The sizes of a Button that a page can hold room for. */
export type RecordPageActionSize = 'default' | 'large'

export type RecordPageSlots = {
  header: string
  body: string
  fragmentTitle?: string
}

export type RecordPageProps = {
  title: string
  /**
   * Room for two lines of the title where the page is narrow, however long the name is. Pass it both while
   * the record is read and once it is there, so a name that wraps moves nothing below it.
   */
  titleLines?: 2
  /**
   * Room for one row of commands of this size, whether or not the record has any. Pass it both while the
   * record is read and once it is there, so commands that come, or do not, move nothing below them. Where
   * the page is narrow the commands have a row of their own, and a record without commands keeps it empty.
   */
  actionSize?: RecordPageActionSize
  body: JSXChild
  context?: JSXChild
  variant?: 'operational'
  /**
   * `wide` widens a page without a rail to the record measure. `full` uses the page's width up to
   * 120rem, with a 22.5rem rail flush with the header's commands.
   */
  width?: 'default' | 'wide' | 'full'
  scope?: string | null
  status?: JSXChild
  actions?: JSXChild
  /**
   * The way back (a `BackAction`), left of the title. With it the arrow, the title, the status badges and
   * the actions share one wrapping row, and on a phone the arrow stands in a column of its own.
   */
  back?: JSXChild
  meta?: JSXChild
  /**
   * Where the record stands in its process (a `StagePath`). It belongs to the record's identity, so it is
   * the header's last row and the header owns its spacing; `controller` is for a working editor below it.
   */
  path?: JSXChild
  controller?: JSXChild
  navigation?: JSXChild
  aside?: JSXChild
  asideLabel?: string | null
  /**
   * Where the rail goes once the page stacks into one column. `after` (default) follows the record;
   * `before` leads it, for a rail of blockers the reader must see first. A leading rail also comes
   * first in the document, so focus and reading order match what a narrow screen shows; a wide page
   * still places it in the rail column. `hidden` drops the rail once the page stacks, for a caller that
   * knows the rail has nothing left to show on a narrow page; a wide page keeps it.
   */
  asideWhenStacked?: 'after' | 'before' | 'hidden'
  /**
   * Keep a wide editing region. `wide` stacks the rail through 91.5rem of page width; `wide-window`
   * stacks it in a window narrower than 110rem (1760px), for a document whose lines need the room.
   */
  asideBreakpoint?: 'wide' | 'wide-window'
  slots?: RecordPageSlots
  /**
   * The record is still being read. The header holds a row for each named slot the page has no content for
   * yet, and for an empty `title`, so nothing below it moves when the record arrives. Name the slots the
   * loaded page fills. `label` names the page until its title is known.
   */
  loading?: {
    label: string
    slots: readonly RecordPageLoadingSlot[]
  } | null
}

const Placeholder = (props: { slot: RecordPageLoadingSlot | 'title' }): TemplateResult => (
  <span
    data-ui="record-page-placeholder"
    class="fd-record-page-placeholder"
    data-slot={props.slot}
    aria-hidden="true"
  >
    <span data-ui="skeleton-line" class="fd-skeleton-line" />
  </span>
)

/** The page's own slots, with a placeholder in each one it waits for. */
const held = (props: RecordPageProps): RecordPageProps => {
  if (!props.loading) return props
  const { slots } = props.loading
  const slot = (name: RecordPageLoadingSlot): JSXChild | undefined =>
    props[name] ?? (slots.includes(name) ? <Placeholder slot={name} /> : undefined)
  return {
    ...props,
    status: slot('status'),
    actions: slot('actions'),
    meta: slot('meta'),
    path: slot('path'),
  }
}

type RecordPageKind = Extract<PageIdentityKind, 'record-page' | 'form-page'>

export const recordPage = (given: RecordPageProps, compatibilityKind?: RecordPageKind): TemplateResult => {
  const waiting = held(given)
  // The row of commands is what keeps the room, so it is there even with nothing in it.
  const props = waiting.actionSize && waiting.actions === undefined ? { ...waiting, actions: null } : waiting
  const kind = compatibilityKind ?? 'record-page'
  const leading = props.asideWhenStacked === 'before'
  const identity = pageIdentityContent(
    kind,
    props.loading && !props.title
      ? {
          ...props,
          titleContent: (
            <>
              <span data-ui="visually-hidden" class="fd-visually-hidden">
                {props.loading.label}
              </span>
              <Placeholder slot="title" />
            </>
          ),
        }
      : props,
  )
  const path = props.path !== undefined && (
    <div data-ui={`${kind}-path`} class={`fd-${kind}-path`}>
      {props.path}
    </div>
  )
  const aside = props.aside !== undefined && (
    <aside data-ui={`${kind}-aside`} class={`fd-${kind}-aside`} aria-label={props.asideLabel ?? null}>
      {props.aside}
    </aside>
  )
  if (props.slots?.fragmentTitle !== undefined)
    return (
      <ket-fragments data-title={props.slots.fragmentTitle}>
        <template data-ket-slot={props.slots.header}>
          {identity}
          {path}
        </template>
        <template data-ket-slot={props.slots.body}>{props.body}</template>
      </ket-fragments>
    )
  return (
    <section
      data-ui={kind}
      class={`fd-${kind}`}
      data-scope={props.scope ?? null}
      data-has-aside={String(props.aside !== undefined)}
      data-aside-stacked={
        props.aside !== undefined && props.asideWhenStacked && props.asideWhenStacked !== 'after'
          ? props.asideWhenStacked
          : null
      }
      data-aside-breakpoint={props.asideBreakpoint ?? null}
      data-variant={props.variant ?? null}
      data-width={props.width ?? 'default'}
      data-title-lines={props.titleLines ? String(props.titleLines) : null}
      data-action-size={props.actionSize ?? null}
      data-back={props.back ? 'true' : null}
      data-pattern="record"
      aria-busy={props.loading ? 'true' : null}
    >
      {props.context != null && (
        <div data-ui={`${kind}-context`} class={`fd-${kind}-context`}>
          {props.context}
        </div>
      )}
      <header data-ui={`${kind}-header`} class={`fd-${kind}-header`} data-ket-slot={props.slots?.header}>
        {identity}
        {path}
      </header>
      {props.controller !== undefined && (
        <div data-ui={`${kind}-controller`} class={`fd-${kind}-controller`}>
          {props.controller}
        </div>
      )}
      {props.navigation !== undefined && (
        <div data-ui={`${kind}-navigation`} class={`fd-${kind}-navigation`}>
          {props.navigation}
        </div>
      )}
      <div data-ui={`${kind}-layout`} class={`fd-${kind}-layout`}>
        {leading && aside}
        <div data-ui={`${kind}-body`} class={`fd-${kind}-body`} data-ket-slot={props.slots?.body}>
          {props.body}
        </div>
        {!leading && aside}
      </div>
    </section>
  )
}

/** One durable subject: create, edit, inspect or advance its workflow. */
export const RecordPage = (props: RecordPageProps): TemplateResult => recordPage(props)
