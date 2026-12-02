import { each, type RenderResult as TemplateResult } from '../../renderer.ts'
import { portoFaifoSymbols } from './porto-faifo.generated.ts'

export const HOOKS = ['icon'] as const

export type IconName = keyof typeof portoFaifoSymbols
export type IconProps = {
  name: IconName
  size?: 'small' | 'default' | 'large'
  tone?: 'inherit' | 'muted' | 'info' | 'positive' | 'warning' | 'danger'
  /** Omit for decoration; the containing control owns its accessible name. */
  label?: string
}

const opticalSize = { small: 16, default: 20, large: 24 } as const

export const Icon = (props: IconProps): TemplateResult => {
  const size = props.size ?? 'default'
  const geometry = opticalSize[size]
  const paths: { d: string; opacity?: string }[] = portoFaifoSymbols[props.name][geometry]

  return (
    <svg
      data-ui="icon"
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
