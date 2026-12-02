import type { RenderChild, RenderResult } from '../../renderer.ts'

export type PageIdentityKind =
  | 'page'
  | 'list-page'
  | 'record-page'
  | 'form-page'
  | 'workspace-page'
  | 'dashboard-page'
  | 'board-page'

export type PageIdentityProps = {
  context?: RenderChild
  eyebrow?: string | null
  title: string
  description?: RenderChild
  status?: RenderChild
  actions?: RenderChild
  /** Retain action content while removing an empty or conditional identity slot from layout. */
  actionsHidden?: boolean
  meta?: RenderChild
}

/**
 * The single identity band shared by every full-page component and recipe.
 */
export const pageIdentityContent = (kind: PageIdentityKind, props: PageIdentityProps): RenderResult => (
  <>
    <div data-ui={`${kind}-heading`} data-faifo-page-identity="heading">
      {!!props.eyebrow && (
        <p data-ui={`${kind}-eyebrow`} data-faifo-page-identity="eyebrow">
          {props.eyebrow}
        </p>
      )}
      <div data-ui={`${kind}-title-row`} data-faifo-page-identity="title-row">
        <h1 data-ui={`${kind}-title`} data-faifo-page-identity="title">
          {props.title}
        </h1>
        {props.actions !== undefined && (
          <div
            data-ui={`${kind}-actions`}
            data-faifo-page-identity="actions"
            hidden={props.actionsHidden === true}
          >
            {props.actions}
          </div>
        )}
      </div>
      {props.description !== undefined && props.description !== null && props.description !== '' && (
        <p data-ui={`${kind}-description`} data-faifo-page-identity="description">
          {props.description}
        </p>
      )}
      {props.status !== undefined && (
        <div data-ui={`${kind}-subline`} data-faifo-page-identity="subline">
          <span data-ui={`${kind}-status`} data-faifo-page-identity="status">
            {props.status}
          </span>
        </div>
      )}
    </div>
    {props.meta !== undefined && (
      <div data-ui={`${kind}-meta`} data-faifo-page-identity="meta">
        {props.meta}
      </div>
    )}
  </>
)

export const pageIdentity = (kind: PageIdentityKind, props: PageIdentityProps): RenderResult => (
  <>
    {props.context != null && (
      <div data-ui={`${kind}-context`} data-faifo-page-identity="context">
        {props.context}
      </div>
    )}
    <header data-ui={`${kind}-header`} data-faifo-page-identity="header">
      {pageIdentityContent(kind, props)}
    </header>
  </>
)
