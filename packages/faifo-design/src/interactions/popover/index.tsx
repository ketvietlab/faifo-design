import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../../primitives/icon/index.tsx'
import { iconX } from '../../primitives/icon/symbols.generated.ts'

export const HOOKS = ['popover', 'popover-trigger', 'popover-panel', 'popover-close'] as const

export type PopoverProps = {
  id: string
  label: string
  trigger: JSXChild
  body: JSXChild
  open: boolean
  openHref: string
  closeHref: string
  closeLabel: string
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
}

export const Popover = (props: PopoverProps): TemplateResult => (
  <span
    data-ui="popover"
    class="fd-popover"
    data-open={String(props.open)}
    data-placement={props.placement ?? 'bottom-start'}
  >
    <a
      data-ui="popover-trigger"
      class="fd-popover-trigger"
      href={props.open ? props.closeHref : props.openHref}
      aria-haspopup="dialog"
      aria-expanded={String(props.open)}
      aria-controls={`${props.id}-panel`}
    >
      {props.trigger}
    </a>
    {props.open && (
      <aside
        data-ui="popover-panel"
        class="fd-popover-panel"
        id={`${props.id}-panel`}
        role="dialog"
        aria-label={props.label}
        tabindex="-1"
      >
        <a
          data-ui="popover-close"
          class="fd-popover-close"
          href={props.closeHref}
          aria-label={props.closeLabel}
        >
          <Icon icon={iconX} size="small" />
        </a>
        {props.body}
      </aside>
    )}
  </span>
)
