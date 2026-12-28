import { each, type RenderResult as TemplateResult } from '../../renderer.ts'
import type { portoFaifoSymbols } from './porto-faifo.generated.ts'
import type { IconData } from './types.ts'

export const HOOKS = ['icon'] as const

export type { IconData, IconPath } from './types.ts'

/**
 * A Porto Faifo symbol by its name. A name draws only once `faifo-design/icons/legacy` (every
 * name) or `registerIcons` (the names you list) has registered it; prefer the icon's own export.
 */
export type IconName = keyof typeof portoFaifoSymbols

/** What a component's `icon` prop takes: one icon from `faifo-design/icons`, or a registered name. */
export type IconSource = IconData | IconName

const registryKey = Symbol.for('faifo-design.icons')
type Registry = Map<string, IconData>
/** Shared through `globalThis`, so a second copy of the package sees the same names. */
const registry = (): Registry => {
  const scope = globalThis as { [registryKey]?: Registry }
  scope[registryKey] ??= new Map()
  return scope[registryKey]
}

/**
 * Lets `name="…"` and string `icon` props draw the icons listed, without pulling in the others:
 * `registerIcons({ plus: iconPlus, x: iconX })`. `import 'faifo-design/icons/legacy'` registers
 * every name at once and puts every icon in the bundle.
 */
export const registerIcons = (icons: { readonly [Name in IconName]?: IconData }): void => {
  const names = registry()
  for (const [name, icon] of Object.entries(icons)) if (icon) names.set(name, icon)
}

const exportName = (name: string): string =>
  `icon${name.replace(/(?:^|-)([a-z0-9])/gu, (_, letter: string) => letter.toUpperCase())}`

/** Returns the data of an icon given by data or by a registered name. */
export const resolveIcon = (source: IconSource): IconData => {
  if (typeof source !== 'string') return source
  const icon = registry().get(source)
  if (icon) return icon
  throw new Error(
    `faifo-design: no icon is registered as "${source}". Pass its data instead ` +
      `(\`${exportName(source)}\` from 'faifo-design/icons'), or load 'faifo-design/icons/legacy' ` +
      `once in the application entry to register every name.`,
  )
}

export type IconLook = {
  size?: 'small' | 'default' | 'large'
  tone?: 'inherit' | 'muted' | 'info' | 'positive' | 'warning' | 'danger'
  /** Omit for decoration; the containing control owns its accessible name. */
  label?: string
}

export type IconProps = IconLook &
  (
    | {
        /**
         * One icon from `faifo-design/icons`, such as `iconPlus`; a bundle keeps only the icons it
         * imports. A name works once registered, like `name`.
         */
        icon: IconSource
        name?: never
      }
    | {
        /**
         * @deprecated Draws only once the name is registered (`faifo-design/icons/legacy` or
         * `registerIcons`). Pass `icon={iconPlus}` from `faifo-design/icons` instead of `name="plus"`.
         */
        name: IconName
        icon?: never
      }
  )

const opticalSize = { small: 16, default: 20, large: 24 } as const

export const Icon = (props: IconProps): TemplateResult => {
  const size = props.size ?? 'default'
  const geometry = opticalSize[size]
  const paths = resolveIcon(props.icon ?? (props.name as IconName))[geometry]

  return (
    <svg
      data-ui="icon"
      class="fd-icon"
      data-size={size}
      data-tone={props.tone ?? 'inherit'}
      viewBox={`0 0 ${geometry} ${geometry}`}
      fill="currentColor"
      focusable="false"
      role={props.label ? 'img' : undefined}
      aria-label={props.label ?? null}
      aria-hidden={props.label ? null : 'true'}
    >
      {each(
        paths,
        (_, index) => index,
        (path) => (
          <path d={path.d} opacity={path.opacity} />
        ),
      )}
    </svg>
  )
}
