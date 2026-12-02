import type { RenderChild, RenderResult } from '../../renderer.ts'

export const HOOKS = ['tooltip', 'tooltip-trigger', 'tooltip-content'] as const

export const Tooltip = (props: {
  id: string
  text: string
  trigger: RenderChild | ((association: { describedBy: string }) => RenderChild)
  placement?: 'top' | 'right' | 'bottom' | 'left'
}): RenderResult => (
  <span data-ui="tooltip" data-placement={props.placement ?? 'top'}>
    <span data-ui="tooltip-trigger">
      {typeof props.trigger === 'function' ? props.trigger({ describedBy: props.id }) : props.trigger}
    </span>
    <span data-ui="tooltip-content" id={props.id} role="tooltip">
      {props.text}
    </span>
  </span>
)
