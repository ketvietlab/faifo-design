import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../icon/index.tsx'
import { iconImage, iconPlus, iconX } from '../icon/symbols.generated.ts'
import type { IconSource } from '../icon/index.tsx'

export const HOOKS = [
  'badge',
  'badge-pip',
  'tag-label',
  'avatar-image',
  'avatar-initials',
  'tag',
  'tag-remove',
  'tag-add',
  'tag-add-label',
  'count-badge',
  'avatar',
  'code',
  'code-block',
  'text',
  'media-label',
  'media-label-image',
  'media-label-copy',
] as const

export type TextVariant =
  | 'bodyXs'
  | 'bodySm'
  | 'bodyMd'
  | 'bodyLg'
  | 'headingXs'
  | 'headingSm'
  | 'headingMd'
  | 'headingLg'
  | 'headingXl'
  | 'heading2xl'
  | 'heading3xl'
export type TextProps = {
  children: JSXChild
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'strong' | 'dt' | 'dd' | 'legend'
  id?: string
  variant?: TextVariant
  tone?: 'default' | 'muted' | 'disabled' | 'info' | 'positive' | 'warning' | 'danger' | 'inherit'
  fontWeight?: 'regular' | 'medium' | 'semibold' | 'bold'
  alignment?: 'start' | 'center' | 'end'
  numeric?: boolean
  truncate?: boolean
  breakWord?: boolean
  visuallyHidden?: boolean
}

/** Typography role is independent of document heading level. Omitted variant inherits. */
export const Text = (props: TextProps): TemplateResult => {
  const Element = props.as ?? 'span'
  return (
    <Element
      data-ui="text"
      class="fd-text"
      id={props.id}
      data-tone={props.tone ?? 'default'}
      data-variant={props.variant ?? null}
      data-weight={props.fontWeight ?? null}
      data-align={props.alignment ?? null}
      data-numeric={props.numeric ? 'true' : null}
      data-truncate={props.truncate ? 'true' : null}
      data-break-word={props.breakWord ? 'true' : null}
      data-visually-hidden={props.visuallyHidden ? 'true' : null}
    >
      {props.children}
    </Element>
  )
}

/**
 * A readable row name with optional media. Empty collections do not pay for an unused image column.
 * A reserved slot without an image shows a muted placeholder icon, so a row that has no photo
 * reads as "no photo" rather than as a missing one.
 */
export const MediaLabel = (props: {
  label: string
  src?: string
  reserveImage?: boolean
  /** Glyph drawn in a reserved slot that has no image: icon data, or a registered name. */
  placeholder?: IconSource
}): TemplateResult => (
  <span data-ui="media-label" class="fd-media-label">
    {props.src || props.reserveImage ? (
      <span
        data-ui="media-label-image"
        class="fd-media-label-image"
        data-empty={props.src ? null : 'true'}
        aria-hidden="true"
      >
        {props.src ? (
          <img src={props.src} alt="" loading="lazy" decoding="async" />
        ) : (
          <Icon icon={props.placeholder ?? iconImage} size="small" tone="muted" />
        )}
      </span>
    ) : null}
    <span data-ui="media-label-copy" class="fd-media-label-copy">
      {props.label}
    </span>
  </span>
)

export type Tone = 'neutral' | 'info' | 'positive' | 'warning' | 'danger'

export type BadgeProps = {
  label: string
  tone?: Tone
  value?: string
  size?: 'small' | 'default'
} & (
  | { icon?: IconSource; progress?: never }
  | { icon?: never; progress?: 'incomplete' | 'partiallyComplete' | 'complete'; progressLabel?: string }
)

export const Badge = (props: BadgeProps): TemplateResult => (
  <span
    data-ui="badge"
    class="fd-badge"
    data-pattern="badge"
    data-tone={props.tone ?? 'neutral'}
    data-size={props.size ?? 'default'}
    data-value={props.value ?? ''}
  >
    {props.icon && <Icon icon={props.icon} size="small" />}
    {props.progress && (
      <span data-ui="badge-pip" class="fd-badge-pip" data-progress={props.progress} aria-hidden="true" />
    )}
    {props.progress && (
      <span data-ui="visually-hidden" class="fd-visually-hidden">
        {props.progressLabel ??
          (
            {
              incomplete: 'Incomplete',
              partiallyComplete: 'Partially complete',
              complete: 'Complete',
            } as const
          )[props.progress]}
        :{' '}
      </span>
    )}
    <Text>{props.label}</Text>
  </span>
)

/** Fills of a solid tag that carry no meaning: a category that only has to differ from the others. */
export type TagHue = 'purple' | 'teal' | 'pink'

export type TagProps = {
  label: string
  href?: string
  removeHref?: string | null
  removeLabel?: string | null
  /** A native form command; form can target an external form. */
  removeCommand?: { name: string; value: string; form?: string }
  disabled?: boolean
  truncate?: boolean
  /** Small fits a dense row, such as a list item. */
  size?: 'small' | 'default'
} & (
  | { variant?: 'outline'; tone?: never }
  /**
   * A filled tag with a white label, for a category the reader has to spot. Tone picks the fill:
   * a semantic tone where the colour means something, a hue where it only tells categories apart.
   */
  | { variant: 'solid'; tone?: Tone | TagHue }
)

export const Tag = (props: TagProps): TemplateResult => (
  <span
    data-ui="tag"
    class="fd-tag"
    data-variant={props.variant === 'solid' ? 'solid' : null}
    data-tone={props.variant === 'solid' ? (props.tone ?? 'neutral') : null}
    data-size={props.size === 'small' ? 'small' : null}
    data-truncate={props.truncate ? 'true' : null}
    aria-disabled={props.disabled ? 'true' : null}
  >
    {props.href && !props.disabled ? (
      <a data-ui="tag-label" class="fd-tag-label" href={props.href}>
        {props.label}
      </a>
    ) : (
      <span data-ui="tag-label" class="fd-tag-label">
        {props.label}
      </span>
    )}
    {props.removeCommand ? (
      <button
        data-ui="tag-remove"
        class="fd-tag-remove"
        type="submit"
        name={props.removeCommand.name}
        value={props.removeCommand.value}
        form={props.removeCommand.form ?? null}
        disabled={props.disabled === true}
        aria-label={props.removeLabel ?? `Remove ${props.label}`}
      >
        <Icon icon={iconX} size="small" />
      </button>
    ) : props.removeHref ? (
      props.disabled ? (
        <button
          data-ui="tag-remove"
          class="fd-tag-remove"
          type="button"
          disabled
          aria-label={props.removeLabel ?? `Remove ${props.label}`}
        >
          <Icon icon={iconX} size="small" />
        </button>
      ) : (
        <a
          data-ui="tag-remove"
          class="fd-tag-remove"
          href={props.removeHref}
          aria-label={props.removeLabel ?? `Remove ${props.label}`}
        >
          <Icon icon={iconX} size="small" />
        </a>
      )
    ) : null}
  </span>
)

export type TagAddProps = {
  /** The action, such as "Add label". It names the control and, with showLabel, is its visible text. */
  label: string
  /** Show the label beside the plus. Without it the plus stands alone and the label is its name and tooltip. */
  showLabel?: boolean
  /** Small matches a small tag in a list row. */
  size?: 'small' | 'default'
  disabled?: boolean
  id?: string
} & (
  | {
      /** Navigate to the page or dialog that adds a tag. */
      href: string
      command?: never
      expanded?: never
      controls?: never
    }
  | {
      /** A native form command; form can target an external form. */
      command: { name: string; value: string; form?: string }
      href?: never
      expanded?: never
      controls?: never
    }
  | {
      href?: never
      command?: never
      /** For a button that opens a picker: whether the picker is open now. */
      expanded?: boolean
      /** The id of the picker the button opens. */
      controls?: string | null
    }
)

/** The control that adds a tag, placed after the tags it adds to. */
export const TagAdd = (props: TagAddProps): TemplateResult => {
  const content = (
    <>
      <Icon icon={iconPlus} size="small" />
      {props.showLabel ? (
        <span data-ui="tag-add-label" class="fd-tag-add-label">
          {props.label}
        </span>
      ) : null}
    </>
  )
  const shared = {
    id: props.id,
    'data-ui': 'tag-add',
    class: 'fd-tag-add',
    'data-size': props.size === 'small' ? 'small' : null,
    'data-icon-only': props.showLabel ? null : 'true',
    'aria-label': props.showLabel ? null : props.label,
    title: props.showLabel ? undefined : props.label,
  }
  if (props.href !== undefined && !props.disabled)
    return (
      <a {...shared} href={props.href}>
        {content}
      </a>
    )
  return (
    <button
      {...shared}
      type={props.command ? 'submit' : 'button'}
      name={props.command?.name ?? null}
      value={props.command?.value ?? null}
      form={props.command?.form ?? null}
      disabled={props.disabled === true}
      aria-expanded={props.expanded === undefined ? null : props.expanded ? 'true' : 'false'}
      aria-controls={props.controls ?? null}
    >
      {content}
    </button>
  )
}

export const CountBadge = (props: { count: number; label: string; announce?: boolean }): TemplateResult => (
  <span data-ui="count-badge" class="fd-count-badge" role={props.announce ? 'status' : undefined}>
    <span aria-hidden="true">
      <Text numeric>{String(props.count)}</Text>
    </span>
    <span data-ui="visually-hidden" class="fd-visually-hidden">
      {props.label}
    </span>
  </span>
)

export const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  const first = parts.length > 1 ? parts[parts.length - 1]! : parts[0]!
  const second = parts.length > 2 ? parts[parts.length - 2]! : ''
  return (second.slice(0, 1) + first.slice(0, 1)).toLocaleUpperCase('vi')
}

export type AvatarProps = {
  name: string
  size?: 'small' | 'default' | 'large'
  src?: string
  /** Informative when rendered alone; defaults to decoration beside a name. */
  decorative?: boolean
}

export const Avatar = (props: AvatarProps): TemplateResult => (
  // biome-ignore lint/a11y/useAriaPropsSupportedByRole: only the informative img branch has an accessible name.
  <span
    data-ui="avatar"
    class="fd-avatar"
    data-pattern="avatar"
    data-size={props.size ?? 'default'}
    title={props.name}
    role={props.decorative === false ? 'img' : undefined}
    aria-label={props.decorative === false ? props.name : null}
    aria-hidden={props.decorative === false ? null : 'true'}
  >
    <span data-ui="avatar-initials" class="fd-avatar-initials">
      {initials(props.name)}
    </span>
    {props.src && (
      <img
        data-ui="avatar-image"
        class="fd-avatar-image"
        src={props.src}
        alt=""
        loading="lazy"
        decoding="async"
      />
    )}
  </span>
)

export const Code = (props: { value: string; context?: string | null }): TemplateResult => (
  <code data-ui="code" class="fd-code" data-context={props.context ?? null}>
    {props.value}
  </code>
)

/**
 * Multi-line machine text: a request body, a response, a command. The block
 * keeps whitespace, scrolls inside itself past a bounded height, and is a
 * named, focusable region so keyboard users can scroll it. `wrap` breaks long
 * lines instead of scrolling sideways, for prose-like values such as commands.
 */
export const CodeBlock = (props: {
  value: string
  label: string
  language?: string | null
  wrap?: boolean
}): TemplateResult => (
  // A scrollable region must be reachable by keyboard (WCAG 2.1.1).
  <pre
    data-ui="code-block"
    class="fd-code-block"
    data-language={props.language ?? null}
    data-wrap={props.wrap === true ? 'true' : null}
    role="region"
    aria-label={props.label}
    tabindex="0"
  >
    <code>{props.value}</code>
  </pre>
)
