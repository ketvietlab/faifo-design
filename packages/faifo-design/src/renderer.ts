import type { JSXChild, TemplateResult } from '@ketvietlab/ketjs-view'

// Shared render types and keyed list helper for component source. This build uses ketjs-view.
// Components import the aliases under the ketjs-view names shown in declarations and examples.
export type RenderChild = JSXChild
export type RenderResult = TemplateResult
export type RenderEvent = Event

export { each } from '@ketvietlab/ketjs-view'
