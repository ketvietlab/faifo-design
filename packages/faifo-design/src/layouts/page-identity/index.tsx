import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'

export type PageIdentityKind =
  | 'page'
  | 'list-page'
  | 'record-page'
  | 'form-page'
  | 'workspace-page'
  | 'dashboard-page'
  | 'board-page'

export type PageIdentityProps = {
  context?: JSXChild
  eyebrow?: string | null
  title: string
  /** What the heading shows in place of `title`, such as a placeholder while the title is read. */
  titleContent?: JSXChild
  description?: JSXChild
  status?: JSXChild
  actions?: JSXChild
  /** The way back, drawn ahead of the title. Only `RecordPage` offers it. */
  back?: JSXChild
  /** Retain action content while removing an empty or conditional identity slot from layout. */
  actionsHidden?: boolean
  meta?: JSXChild
}

/**
 * The single identity band shared by every full-page component and recipe.
 */
export const pageIdentityContent = (kind: PageIdentityKind, props: PageIdentityProps): TemplateResult => (
  <>
    <div data-ui={`${kind}-heading`} class={`fd-${kind}-heading`} data-faifo-page-identity="heading">
      {!!props.eyebrow && (
        <p data-ui={`${kind}-eyebrow`} class={`fd-${kind}-eyebrow`} data-faifo-page-identity="eyebrow">
          {props.eyebrow}
        </p>
      )}
      {!!props.back && (
        <div data-ui={`${kind}-back`} class={`fd-${kind}-back`}>
          {props.back}
        </div>
      )}
      <div data-ui={`${kind}-title-row`} class={`fd-${kind}-title-row`} data-faifo-page-identity="title-row">
        <h1 data-ui={`${kind}-title`} class={`fd-${kind}-title`} data-faifo-page-identity="title">
          {props.titleContent ?? props.title}
        </h1>
        {props.actions !== undefined && (
          <div
            data-ui={`${kind}-actions`}
            class={`fd-${kind}-actions`}
            data-faifo-page-identity="actions"
            hidden={props.actionsHidden === true}
          >
            {props.actions}
          </div>
        )}
      </div>
      {props.description !== undefined && props.description !== null && props.description !== '' && (
        <p
          data-ui={`${kind}-description`}
          class={`fd-${kind}-description`}
          data-faifo-page-identity="description"
        >
          {props.description}
        </p>
      )}
      {props.status !== undefined && (
        <div data-ui={`${kind}-subline`} class={`fd-${kind}-subline`} data-faifo-page-identity="subline">
          <span data-ui={`${kind}-status`} class={`fd-${kind}-status`} data-faifo-page-identity="status">
            {props.status}
          </span>
        </div>
      )}
    </div>
    {props.meta !== undefined && (
      <div data-ui={`${kind}-meta`} class={`fd-${kind}-meta`} data-faifo-page-identity="meta">
        {props.meta}
      </div>
    )}
  </>
)

export const pageIdentity = (kind: PageIdentityKind, props: PageIdentityProps): TemplateResult => (
  <>
    {props.context != null && (
      <div data-ui={`${kind}-context`} class={`fd-${kind}-context`} data-faifo-page-identity="context">
        {props.context}
      </div>
    )}
    <header data-ui={`${kind}-header`} class={`fd-${kind}-header`} data-faifo-page-identity="header">
      {pageIdentityContent(kind, props)}
    </header>
  </>
)
