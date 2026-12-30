import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../../primitives/icon/index.tsx'
import { iconX } from '../../primitives/icon/symbols.generated.ts'

export const HOOKS = [
  'modal-layer',
  'modal-backdrop',
  'modal-sheet',
  'modal-head',
  'modal-heading',
  'modal-title-row',
  'modal-title',
  'modal-description',
  'modal-close',
  'modal-body',
  'modal-actions',
] as const

export const ModalSheet = (props: {
  id: string
  title: string
  body: JSXChild
  /** Required for `overlay`: a route modal closes by navigating. Ignored in `client` mode. */
  closeHref?: string
  closeLabel: string
  description?: string | null
  /**
   * What state the thing in this dialog is in, beside its title — a badge, not a
   * sentence. It belongs to the heading, so it stays put when the body scrolls
   * and is read out with the title rather than after it.
   */
  status?: JSXChild
  actions?: JSXChild
  presentation?: 'sheet' | 'dialog'
  /**
   * `narrow` (400px) and `compact` (440px) are for a dialog that asks only a few things. Workspace
   * dialogs use the available viewport width, with the same overlay margin. Every size is full screen
   * below 768px.
   */
  size?: 'narrow' | 'compact' | 'small' | 'default' | 'large' | 'workspace'
  /**
   * `content` (default) lets a dialog grow with its body up to the viewport cap. `fixed`
   * holds the dialog at that cap so switching between tabs of different heights does not
   * resize it; the body scrolls inside while the head stays put.
   */
  height?: 'content' | 'fixed'
  /**
   * Overrides `fixed`'s height (default: the viewport cap, `100dvh` minus a margin —
   * tall on most screens). A CSS length or `calc()`/`min()` expression, for a dialog
   * whose own content is shorter than the viewport and would otherwise sit in a mostly
   * empty frame. Stored in a CSS custom property so responsive fullscreen rules
   * still take precedence. Ignored when `height` is not `fixed`.
   */
  fixedHeight?: string
  /**
   * `overlay` is URL-owned: its close controls are links the route runtime
   * follows. `client` belongs to a modal island that opens and closes it in the
   * browser: close controls are buttons, and it carries no route-modal marker, so
   * no navigation layer ever treats closing it as a page change.
   */
  mode?: 'overlay' | 'embedded' | 'client'
  /** A native dialog ancestor can own the accessible dialog role and name. */
  dialogSemantics?: 'self' | 'parent'
  unsavedPrompt?: string | null
}): TemplateResult => {
  const client = props.mode === 'client'
  const embedded = props.mode === 'embedded'
  return (
    <div
      data-ui="modal-layer"
      class="fd-modal-layer"
      data-mode={props.mode ?? 'overlay'}
      data-route-modal={embedded || client ? null : 'true'}
      data-client-modal={client ? 'true' : null}
      data-presentation={props.presentation ?? 'sheet'}
      data-unsaved-prompt={props.unsavedPrompt ?? null}
    >
      {client ? (
        <button
          data-ui="modal-backdrop"
          class="fd-modal-backdrop"
          type="button"
          aria-hidden="true"
          tabIndex={-1}
        >
          <span>{props.closeLabel}</span>
        </button>
      ) : (
        <a
          data-ui="modal-backdrop"
          class="fd-modal-backdrop"
          href={props.closeHref ?? '#'}
          aria-label={props.closeLabel}
        >
          <span>{props.closeLabel}</span>
        </a>
      )}
      <section
        id={props.id}
        data-ui="modal-sheet"
        class="fd-modal-sheet"
        data-size={props.size ?? 'default'}
        data-height={props.height === 'fixed' ? 'fixed' : null}
        style={
          props.height === 'fixed' && props.fixedHeight
            ? `--faifo-modal-fixed-height: ${props.fixedHeight}`
            : undefined
        }
        {...(props.dialogSemantics === 'parent'
          ? {}
          : { role: 'dialog', 'aria-modal': embedded ? 'false' : 'true' })}
        aria-labelledby={props.dialogSemantics === 'parent' ? null : `${props.id}-title`}
        aria-describedby={
          props.dialogSemantics !== 'parent' && props.description ? `${props.id}-description` : null
        }
        tabindex={embedded ? null : '-1'}
      >
        <header data-ui="modal-head" class="fd-modal-head">
          <div data-ui="modal-heading" class="fd-modal-heading">
            <div data-ui="modal-title-row" class="fd-modal-title-row">
              <h2 data-ui="modal-title" class="fd-modal-title" id={`${props.id}-title`}>
                {props.title}
              </h2>
              {props.status !== undefined && props.status}
            </div>
            {!!props.description && (
              <p data-ui="modal-description" class="fd-modal-description" id={`${props.id}-description`}>
                {props.description}
              </p>
            )}
          </div>
          {client ? (
            <button
              data-ui="modal-close"
              class="fd-modal-close"
              type="button"
              aria-label={props.closeLabel}
              title={props.closeLabel}
            >
              <Icon icon={iconX} size="small" />
            </button>
          ) : (
            <a
              data-ui="modal-close"
              class="fd-modal-close"
              href={props.closeHref ?? '#'}
              aria-label={props.closeLabel}
              title={props.closeLabel}
            >
              <Icon icon={iconX} size="small" />
            </a>
          )}
        </header>
        <div data-ui="modal-body" class="fd-modal-body">
          {props.body}
        </div>
        {props.actions !== undefined && (
          <footer data-ui="modal-actions" class="fd-modal-actions">
            {props.actions}
          </footer>
        )}
      </section>
    </div>
  )
}
