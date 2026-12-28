import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../../primitives/icon/index.tsx'
import {
  iconMinus,
  iconPlus,
  iconTrendingDown,
  iconTrendingUp,
} from '../../primitives/icon/symbols.generated.ts'
import { Text } from '../../primitives/status/index.tsx'
import type { Tone } from '../../primitives/status.tsx'
import type { BodySlot } from '../body-slot.ts'

export const HOOKS = [
  'stack',
  'inline',
  'grid',
  'card-grid',
  'surface',
  'surface-head',
  'surface-heading',
  'surface-title',
  'surface-description',
  'surface-actions',
  'disclosure',
  'disclosure-summary',
  'disclosure-body',
  'disclosure-label',
  'disclosure-meta',
  'disclosure-leading',
  'section',
  'section-head',
  'section-eyebrow',
  'section-title',
  'section-description',
  'section-actions',
  'section-body',
  'content-card',
  'card-media',
  'card-content',
  'card-head',
  'card-leading',
  'card-heading',
  'card-eyebrow',
  'card-title',
  'card-summary',
  'card-status',
  'card-body',
  'card-meta',
  'card-actions',
  'kanban',
  'kanban-empty',
  'kanban-card',
  'kanban-media',
  'kanban-title',
  'kanban-meta',
  'kanban-note',
  'kanban-actions',
  'metric',
  'metric-icon',
  'metric-label',
  'metric-value',
  'metric-change',
  'metric-detail',
] as const

export { AppShell, Page, PageHeader, RecordCanvas, RecordSection } from '../shell.tsx'

const Items = (props: { items: readonly JSXChild[] }): TemplateResult => (
  <>
    {each(
      props.items,
      (_, index) => index,
      // biome-ignore lint/complexity/noUselessFragments: `each` requires a TemplateResult callback.
      (item) => (typeof item === 'string' || typeof item === 'number' ? <span>{item}</span> : <>{item}</>),
    )}
  </>
)

type LayoutItems =
  | { items: readonly JSXChild[]; children?: undefined }
  | { items?: undefined; children: JSXChild }

const childrenToItems = (children: JSXChild): readonly JSXChild[] =>
  Array.isArray(children) ? Array.from(children, childrenToItems).flat() : [children]

export type LayoutGap = 'none' | 'tight' | 'compact' | 'column' | 'default' | 'loose'
export type ResponsiveGap = LayoutGap | { desktop: LayoutGap; mobile: LayoutGap }
const gapAttributes = (gap: ResponsiveGap | undefined, fallback: LayoutGap) => ({
  'data-gap': typeof gap === 'object' ? gap.desktop : (gap ?? fallback),
  'data-mobile-gap': typeof gap === 'object' ? gap.mobile : null,
})

/**
 * `divided` draws a hairline between items, the peer-section divider of Faifo Design visual contract
 * L3 (a form with several groups, a list of sections in a modal). It never frames
 * an item. `print` says how the stack behaves on a printed page.
 */
export const Stack = (
  props: LayoutItems & {
    gap?: ResponsiveGap
    inlineAlign?: 'start' | 'center' | 'end' | 'stretch'
    divided?: boolean
    /**
     * On paper: `keep` moves the whole stack to the next page rather than splitting it, while it fits
     * on one; `omit` leaves out what only serves the screen, such as a way back or a printing hint.
     */
    print?: 'keep' | 'omit'
  },
): TemplateResult => (
  <div
    data-ui="stack"
    class="fd-stack"
    data-pattern="stack"
    {...gapAttributes(props.gap, 'default')}
    data-inline-align={props.inlineAlign ?? null}
    data-divided={props.divided === true ? 'true' : null}
    data-print={props.print ?? null}
  >
    <Items items={props.items ?? childrenToItems(props.children)} />
  </div>
)

export const Inline = (props: {
  items: readonly JSXChild[]
  gap?: ResponsiveGap
  align?: 'start' | 'center' | 'end' | 'between'
  blockAlign?: 'start' | 'center' | 'end' | 'baseline' | 'stretch'
  wrap?: boolean
}): TemplateResult => (
  <div
    data-ui="inline"
    class="fd-inline"
    {...gapAttributes(props.gap, 'compact')}
    data-align={props.align ?? null}
    data-block-align={props.blockAlign ?? null}
    data-wrap={props.wrap === false ? 'false' : null}
  >
    <Items items={props.items} />
  </div>
)

/**
 * Fixed columns. `align="stretch"` gives every block in a row the row's height,
 * so side-by-side dashboard cards end on one line instead of leaving a hole
 * under the shorter one. `minimum` (the `CardGrid` widths: 12, 17 or 23rem) keeps
 * at most `columns` but drops one whenever a column would be narrower, so the grid
 * follows the room it has (beside an open sidebar) rather than the viewport.
 */
export const Grid = (
  props: LayoutItems & {
    columns?: 2 | 3 | 4
    mobileColumns?: 1 | 2
    gap?: ResponsiveGap
    align?: 'start' | 'stretch'
    minimum?: 'compact' | 'default' | 'wide'
  },
): TemplateResult => (
  <div
    data-ui="grid"
    class="fd-grid"
    data-columns={String(props.columns ?? 3)}
    data-align={props.align === 'stretch' ? 'stretch' : null}
    data-minimum={props.minimum ?? null}
    {...gapAttributes(props.gap, 'default')}
    data-mobile-columns={props.mobileColumns ? String(props.mobileColumns) : null}
  >
    <Items items={props.items ?? childrenToItems(props.children)} />
  </div>
)

export type CardGridProps<T> = {
  items: readonly T[]
  id: (item: T) => unknown
  card: (item: T) => TemplateResult
  minimum?: 'compact' | 'default' | 'wide'
}

/** An adaptive card collection; unlike `Grid`, column count follows available width. */
export const CardGrid = <T,>(props: CardGridProps<T>): TemplateResult => (
  <div
    data-ui="card-grid"
    class="fd-card-grid"
    data-minimum={props.minimum === 'default' ? null : props.minimum}
  >
    {each(props.items, props.id, (item) => props.card(item))}
  </div>
)

export const Surface = (
  props: BodySlot & {
    title?: string
    /** One line under the title. A dashboard block keeps its heading, context and content in one card. */
    description?: string | null
    actions?: JSXChild
    tone?: 'default' | 'subtle' | 'raised'
    padding?: 'none' | 'compact' | 'default'
    /** The card's anchor, for a link elsewhere on the page that points at it (`#id`). */
    id?: string
  },
): TemplateResult => (
  <div
    data-ui="surface"
    class="fd-surface"
    id={props.id}
    data-tone={props.tone ?? 'default'}
    data-padding={props.padding ?? 'default'}
    data-has-heading={props.title ? 'true' : null}
  >
    {props.title && (
      <header data-ui="surface-head" class="fd-surface-head">
        {props.description ? (
          <div data-ui="surface-heading" class="fd-surface-heading">
            <h2 data-ui="surface-title" class="fd-surface-title">
              <Text>{props.title}</Text>
            </h2>
            <p data-ui="surface-description" class="fd-surface-description">
              {props.description}
            </p>
          </div>
        ) : (
          <h2 data-ui="surface-title" class="fd-surface-title">
            <Text>{props.title}</Text>
          </h2>
        )}
        {props.actions !== undefined && (
          <div data-ui="surface-actions" class="fd-surface-actions">
            {props.actions}
          </div>
        )}
      </header>
    )}
    {props.body !== undefined ? props.body : props.children}
  </div>
)

/** Native, keyboard-accessible progressive disclosure for dense secondary detail. */
/**
 * Detail behind one line. `meta` is what the line says about it at a glance (a
 * status, a level), kept beside the label so a closed list still reads.
 */
export const Disclosure = (props: {
  summary: string
  meta?: JSXChild
  /** What the line starts with, before its label: a small image or icon of the item (a variant's photo). */
  leading?: JSXChild
  body: JSXChild
  open?: boolean
}): TemplateResult => (
  <details data-ui="disclosure" class="fd-disclosure" open={props.open === true ? true : undefined}>
    <summary data-ui="disclosure-summary" class="fd-disclosure-summary">
      {props.meta === undefined && props.leading === undefined ? (
        props.summary
      ) : (
        <>
          {props.leading !== undefined && (
            <span data-ui="disclosure-leading" class="fd-disclosure-leading">
              {props.leading}
            </span>
          )}
          <span data-ui="disclosure-label" class="fd-disclosure-label">
            {props.summary}
          </span>
          {props.meta !== undefined && (
            <span data-ui="disclosure-meta" class="fd-disclosure-meta">
              {props.meta}
            </span>
          )}
        </>
      )}
      <Icon icon={iconPlus} size="small" />
    </summary>
    <div data-ui="disclosure-body" class="fd-disclosure-body">
      {props.body}
    </div>
  </details>
)

export const Section = (
  props: BodySlot & {
    title: string
    description?: string | null
    eyebrow?: string | null
    actions?: JSXChild
    /**
     * Names the section by its title. Give one when sections repeat the same fields (one per guest, one per
     * line): a field's label alone ("Name") then does not say whose it is.
     */
    id?: string | null
  },
): TemplateResult => (
  <section
    data-ui="section"
    class="fd-section"
    id={props.id ?? undefined}
    aria-labelledby={props.id ? `${props.id}-title` : undefined}
  >
    <header data-ui="section-head" class="fd-section-head">
      <div>
        {!!props.eyebrow && (
          <p data-ui="section-eyebrow" class="fd-section-eyebrow">
            {props.eyebrow}
          </p>
        )}
        <h2 data-ui="section-title" class="fd-section-title" id={props.id ? `${props.id}-title` : undefined}>
          <Text>{props.title}</Text>
        </h2>
        {!!props.description && (
          <p data-ui="section-description" class="fd-section-description">
            {props.description}
          </p>
        )}
      </div>
      {props.actions !== undefined && (
        <div data-ui="section-actions" class="fd-section-actions">
          {props.actions}
        </div>
      )}
    </header>
    <div data-ui="section-body" class="fd-section-body">
      {props.body !== undefined ? props.body : props.children}
    </div>
  </section>
)

export type ContentCardProps = {
  title: string
  eyebrow?: string | null
  summary?: string | null
  leading?: JSXChild
  media?: JSXChild
  /**
   * `top` (default) runs `media` edge to edge above the card. `start` keeps a square
   * picture beside all of the card's content, for catalogue items whose image identifies
   * them; the `meta` row then holds the item's key figure (a price) at the content's end.
   */
  mediaPlacement?: 'top' | 'start'
  status?: JSXChild
  body?: JSXChild
  meta?: JSXChild
  actions?: JSXChild
  href?: string | null
  selected?: boolean
  tone?: 'default' | 'subtle' | 'raised'
  padding?: 'compact' | 'default'
}

export const ContentCard = (props: ContentCardProps): TemplateResult => {
  const besideMedia = props.media !== undefined && props.mediaPlacement === 'start'
  const content = (
    <>
      <header data-ui="card-head" class="fd-card-head">
        {props.leading !== undefined && (
          <span data-ui="card-leading" class="fd-card-leading" aria-hidden="true">
            {props.leading}
          </span>
        )}
        <div data-ui="card-heading" class="fd-card-heading">
          {!!props.eyebrow && (
            <p data-ui="card-eyebrow" class="fd-card-eyebrow">
              {props.eyebrow}
            </p>
          )}
          <h3 data-ui="card-title" class="fd-card-title">
            {props.href ? <a href={props.href}>{props.title}</a> : props.title}
          </h3>
          {!!props.summary && (
            <p data-ui="card-summary" class="fd-card-summary">
              {props.summary}
            </p>
          )}
        </div>
        {props.status !== undefined && (
          <div data-ui="card-status" class="fd-card-status">
            {props.status}
          </div>
        )}
      </header>
      {props.body !== undefined && (
        <div data-ui="card-body" class="fd-card-body">
          {props.body}
        </div>
      )}
      {props.meta !== undefined && (
        <div data-ui="card-meta" class="fd-card-meta">
          {props.meta}
        </div>
      )}
      {props.actions !== undefined && (
        <div data-ui="card-actions" class="fd-card-actions">
          {props.actions}
        </div>
      )}
    </>
  )
  return (
    <article
      data-ui="content-card"
      class="fd-content-card"
      data-interactive={String(!!props.href)}
      data-selected={String(props.selected === true)}
      data-tone={props.tone ?? 'default'}
      data-padding={props.padding ?? 'default'}
      data-media={besideMedia ? 'start' : null}
    >
      {props.media !== undefined && (
        <div data-ui="card-media" class="fd-card-media">
          {props.media}
        </div>
      )}
      {besideMedia ? (
        <div data-ui="card-content" class="fd-card-content">
          {content}
        </div>
      ) : (
        content
      )}
    </article>
  )
}

export type KanbanCardProps = {
  id: string
  title: string
  href?: string | null
  media?: JSXChild
  meta?: JSXChild
  note?: string | null
  actions?: JSXChild
  selected?: boolean
  /** Native drag source; the product runtime validates and handles the move. */
  draggable?: boolean
}

export const KanbanCard = (props: KanbanCardProps): TemplateResult => (
  <article
    data-ui="kanban-card"
    class="fd-kanban-card"
    data-key={props.id}
    draggable={props.draggable === true ? 'true' : undefined}
    data-interactive={String(!!props.href)}
    data-selected={String(props.selected === true)}
  >
    {props.media !== undefined && (
      <div data-ui="kanban-media" class="fd-kanban-media">
        {props.media}
      </div>
    )}
    <h3 data-ui="kanban-title" class="fd-kanban-title">
      {props.href ? (
        // The link covers the card; a draggable card is dragged as itself, not as a link.
        <a href={props.href} draggable={props.draggable === true ? 'false' : undefined}>
          {props.title}
        </a>
      ) : (
        props.title
      )}
    </h3>
    {props.meta !== undefined && (
      <div data-ui="kanban-meta" class="fd-kanban-meta">
        {props.meta}
      </div>
    )}
    {!!props.note && (
      <p data-ui="kanban-note" class="fd-kanban-note">
        {props.note}
      </p>
    )}
    {props.actions !== undefined && (
      <div data-ui="kanban-actions" class="fd-kanban-actions">
        {props.actions}
      </div>
    )}
  </article>
)

export type KanbanGridProps<T> = {
  rows: readonly T[]
  id: (row: T) => unknown
  card: (row: T) => TemplateResult
  /** A lane remains a usable drop target even when rows is empty. */
  dropTarget?: string
  dropLabel?: string
  emptyLabel?: string
}

export const KanbanGrid = <T,>(props: KanbanGridProps<T>): TemplateResult => (
  <div
    data-ui="kanban"
    class="fd-kanban"
    data-drop-target={props.dropTarget}
    role="group"
    aria-label={props.dropLabel}
  >
    {each(props.rows, props.id, (row) => props.card(row))}
    {props.dropTarget && props.rows.length === 0 && (
      <p data-ui="kanban-empty" class="fd-kanban-empty">
        {props.emptyLabel ?? props.dropLabel}
      </p>
    )}
  </div>
)

/**
 * One number, with the context that makes it mean something.
 *
 * `tone` colours a dot beside the label and nothing else. The number itself stays
 * in the page's ink: a KPI row is read by comparing figures, and four differently
 * coloured figures are compared by colour instead. The dot is drawn only when a
 * tone is passed, so a metric that has no state to report does not grow a grey
 * bullet that means nothing.
 *
 * `href` makes the whole card the link rather than the label, because the card is
 * what the pointer is already over. There is nothing else inside a metric to
 * click, which is exactly why `ContentCard` does the opposite.
 *
 * `change` compares the figure with an earlier period. The label carries the
 * signed amount and the period in words ("+12.4% vs previous 7 days"), the arrow
 * repeats the direction, and the tone says whether that direction is good: a cost
 * that went up is `danger` although its arrow points up. Colour is never the only
 * cue, and the figure itself stays in the page's ink.
 */
export type MetricChange = {
  label: string
  direction: 'up' | 'down' | 'flat'
  tone?: 'positive' | 'danger' | 'neutral'
}

export const Metric = (props: {
  label: string
  value: string | number
  detail?: string | null
  tone?: Tone
  /**
   * A glyph naming the quantity, in a tile beside it. Decorative: the label is
   * the name of the number, so this is hidden from assistive technology.
   */
  icon?: JSXChild
  href?: string | null
  change?: MetricChange | null
}): TemplateResult => {
  const attributes = {
    'data-ui': 'metric',
    class: 'fd-metric',
    'data-tone': props.tone ?? 'neutral',
    // One marker to a card, never two. The dot reports state for a metric that
    // has no glyph; where there is a glyph, the glyph is already the thing the
    // eye lands on, and a coloured bullet beside the label competes with it.
    'data-dot': String(props.tone !== undefined && props.icon === undefined),
  }
  const body = (
    <>
      {props.icon !== undefined && (
        <span data-ui="metric-icon" class="fd-metric-icon" aria-hidden="true">
          {props.icon}
        </span>
      )}
      <p data-ui="metric-label" class="fd-metric-label">
        {props.label}
      </p>
      <p data-ui="metric-value" class="fd-metric-value">
        {String(props.value)}
      </p>
      {!!props.change && (
        <p
          data-ui="metric-change"
          class="fd-metric-change"
          data-direction={props.change.direction}
          data-tone={props.change.tone ?? 'neutral'}
        >
          <Icon
            icon={
              props.change.direction === 'up'
                ? iconTrendingUp
                : props.change.direction === 'down'
                  ? iconTrendingDown
                  : iconMinus
            }
            size="small"
          />
          {props.change.label}
        </p>
      )}
      {!!props.detail && (
        <p data-ui="metric-detail" class="fd-metric-detail">
          {props.detail}
        </p>
      )}
    </>
  )
  return props.href ? (
    <a {...attributes} data-interactive="true" href={props.href}>
      {body}
    </a>
  ) : (
    <article {...attributes} data-interactive="false">
      {body}
    </article>
  )
}
