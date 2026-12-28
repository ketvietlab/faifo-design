import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'

/** The shared mobile drawer frame. Its owning disclosure supplies the content and trigger. */
export const NavigationLayer = (props: {
  id: string
  label: string
  closeLabel: string
  children: JSXChild
}): TemplateResult => (
  <div data-ui="navigation-layer" class="fd-navigation-layer">
    <button
      data-ui="navigation-backdrop"
      class="fd-navigation-backdrop"
      type="button"
      aria-label={props.closeLabel}
      aria-hidden="true"
      tabIndex={-1}
    />
    <div
      data-ui="navigation-drawer"
      class="fd-navigation-drawer"
      id={props.id}
      data-navigation-label={props.label}
      tabIndex={-1}
    >
      {props.children}
    </div>
  </div>
)
