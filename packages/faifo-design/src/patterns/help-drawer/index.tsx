import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../../primitives/icon/index.tsx'
import { iconCircleHelp, iconX } from '../../primitives/icon/symbols.generated.ts'

export const HOOKS = [
  'help-drawer',
  'help-head',
  'help-heading',
  'help-label',
  'help-title',
  'help-close',
  'help-body',
] as const
export type HelpDrawerProps = {
  id: string
  label: string
  title: string
  closeLabel: string
  body: JSXChild
}

/** One screen-owned guide; the shell trigger and shared runtime own opening and focus. */
export const HelpDrawer = (props: HelpDrawerProps): TemplateResult => (
  <dialog data-ui="help-drawer" class="fd-help-drawer" id={props.id} aria-labelledby={`${props.id}-title`}>
    <header data-ui="help-head" class="fd-help-head">
      <Icon icon={iconCircleHelp} />
      <div data-ui="help-heading" class="fd-help-heading">
        <p data-ui="help-label" class="fd-help-label">
          {props.label}
        </p>
        <h2 data-ui="help-title" class="fd-help-title" id={`${props.id}-title`}>
          {props.title}
        </h2>
      </div>
      <button
        data-ui="help-close"
        class="fd-help-close"
        type="button"
        aria-label={props.closeLabel}
        title={props.closeLabel}
      >
        <Icon icon={iconX} />
      </button>
    </header>
    <div data-ui="help-body" class="fd-help-body">
      {props.body}
    </div>
  </dialog>
)
