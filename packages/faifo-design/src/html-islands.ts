import { domHost, type IslandController, type IslandElement, mount, signal } from '@faifoapp/ketjs-view'
import { type FaifoGridIslandConfig, faifoGrid } from './interactions/faifo-grid/index.tsx'
import type { FaifoGridOptions } from './interactions/faifo-grid/runtime.ts'
import { createFaifoTableView, type FaifoTableConfig } from './interactions/faifo-table/index.tsx'
import { createLightboxView, type LightboxIslandProps } from './interactions/lightbox/index.tsx'
import {
  createRelationSelectView,
  type RelationOption,
  type RelationSelectConfig,
  relationSelectInitialValues,
} from './interactions/relation-select/index.tsx'
import {
  createSearchFilterView,
  type SearchFilterConfig,
  type SearchFilterController,
  type SearchFilterIntegration,
} from './interactions/search-filter/index.tsx'

export type IslandHandle<Props> = {
  update(props: Props): void
  destroy(): void
}

export type LightboxMountProps = LightboxIslandProps & {
  onChange?: (activeIndex: number | null) => void
}

export type RelationSelectMountProps = {
  id: string
  config: Omit<RelationSelectConfig, 'manager'> & { manager?: never }
  onChange?: (values: string[]) => void
  onCreate?: (query: string) => RelationOption | Promise<RelationOption>
}

export type SearchFilterMountProps = {
  id: string
  config: Omit<SearchFilterConfig, 'manager'> & { manager?: never }
  onApply: SearchFilterIntegration['apply']
}

/** The mounted bar: `pending` and `cancel` act on it as on `SearchFilterController`. */
export type SearchFilterHandle = IslandHandle<SearchFilterMountProps> &
  Pick<SearchFilterController, 'pending' | 'cancel'>

export type FaifoTableMountProps = {
  id: string
  config: Omit<FaifoTableConfig, 'manager'> & { manager?: never }
  onSelectionChange?: (ids: string[]) => void
}

export type FaifoGridMountProps = {
  id: string
  config: Omit<FaifoGridIslandConfig, 'columns'> & {
    columns: readonly (Omit<FaifoGridIslandConfig['columns'][number], 'search'> & { search?: never })[]
  }
  onChange?: FaifoGridOptions['onChange']
  onEditingChange?: FaifoGridOptions['onEditingChange']
}

const mountedHosts = new WeakSet<HTMLElement>()

function mountIsland<Props extends { id: string; config: object }>(
  element: HTMLElement,
  props: Props,
  create: (props: Props, latest: () => Props) => IslandController,
  lifecycle?: {
    onReplace?: (props: Props) => void
    restoreFocus?: () => void
  },
): IslandHandle<Props> {
  if (mountedHosts.has(element) || element.hasChildNodes())
    throw new Error('A Faifo Design island requires an empty host element.')

  const root = element as unknown as IslandElement
  const document = element.ownerDocument
  const browser = document.defaultView
  if (!browser) throw new Error('A Faifo Design island requires a browser document.')

  const current = signal(props)
  let dispose: (() => void) | undefined
  let destroyed = false
  let disposing = false
  let pending: Props | undefined

  const update = (next: Props): void => {
    if (destroyed) return
    if (disposing) {
      pending = next
      return
    }
    if (dispose && next.id === current().id && next.config === current().config) {
      current.set(next)
      return
    }

    // Validate the new configuration before disposing the current instance.
    const controller = create(next, current)
    const replacing = dispose !== undefined
    const restoreFocus = lifecycle?.restoreFocus
    const hadFocus = restoreFocus && element.contains(document.activeElement)
    dispose?.()
    if (destroyed) return
    // An abort handler may request a newer update during teardown.
    if (pending) {
      const requested = pending
      pending = undefined
      update(requested)
      return
    }
    current.set(next)
    const lifetime = new browser.AbortController()
    let view: ReturnType<typeof mount> | undefined
    dispose = () => {
      dispose = undefined
      disposing = true
      const restoreAfterDestroy = restoreFocus && element.contains(document.activeElement)
      try {
        lifetime.abort()
        try {
          view?.dispose()
        } finally {
          controller.dispose?.()
        }
      } finally {
        element.replaceChildren()
        disposing = false
        if (destroyed) {
          if (restoreAfterDestroy) restoreFocus()
          mountedHosts.delete(element)
        }
      }
    }
    try {
      view = mount(domHost(document), root, controller.view)
      controller.mount?.({ root, lifetime: lifetime.signal })
    } catch (error) {
      // A mount callback can synchronously install a replacement.
      if (!lifetime.signal.aborted) dispose?.()
      throw error
    }
    if (replacing && !lifetime.signal.aborted) {
      if (hadFocus) restoreFocus()
      if (!lifetime.signal.aborted) lifecycle?.onReplace?.(current())
    }
  }

  const destroy = (): void => {
    if (destroyed) return
    destroyed = true
    pending = undefined
    if (disposing) return
    try {
      dispose?.()
    } finally {
      mountedHosts.delete(element)
    }
  }

  mountedHosts.add(element)
  try {
    update(props)
  } catch (error) {
    destroy()
    throw error
  }
  return { update, destroy }
}

function requireLocalConfig(component: string, manager: unknown): void {
  if (manager != null) throw new Error(`${component} mount does not support a KetJS manager.`)
}

export function mountLightbox(
  element: HTMLElement,
  props: LightboxMountProps,
): IslandHandle<LightboxMountProps> {
  return mountIsland(
    element,
    props,
    (initial, latest) => createLightboxView(initial, (index) => latest().onChange?.(index)),
    {
      onReplace: (next) => next.onChange?.(null),
      restoreFocus: () => {
        const thumbnail = element.querySelector<HTMLElement>('[data-ui="lightbox-thumb"]')
        if (thumbnail) {
          thumbnail.focus()
          return
        }
        const temporaryTabIndex = !element.hasAttribute('tabindex')
        if (temporaryTabIndex) element.tabIndex = -1
        try {
          element.focus()
        } finally {
          if (temporaryTabIndex) element.removeAttribute('tabindex')
        }
      },
    },
  )
}

export function mountRelationSelect(
  element: HTMLElement,
  props: RelationSelectMountProps,
): IslandHandle<RelationSelectMountProps> {
  return mountIsland(
    element,
    props,
    (initial, latest) => {
      requireLocalConfig('RelationSelect', initial.config.manager)
      return createRelationSelectView(initial, {
        onChange: (values) => latest().onChange?.(values),
        get onCreate() {
          return latest().onCreate
        },
      })
    },
    { onReplace: (next) => next.onChange?.(relationSelectInitialValues(next.config)) },
  )
}

export function mountSearchFilter(element: HTMLElement, props: SearchFilterMountProps): SearchFilterHandle {
  let shown: SearchFilterController | undefined
  const handle = mountIsland(element, props, (initial, latest) => {
    requireLocalConfig('SearchFilter', initial.config.manager)
    shown = createSearchFilterView(
      initial,
      {
        apply: async (input, signal, context) => {
          await latest().onApply(input, signal, context)
        },
      },
      { standalone: true },
    )
    return shown
  })
  return {
    ...handle,
    pending: () => shown?.pending() ?? false,
    cancel: () => shown?.cancel() ?? false,
  }
}

export function mountFaifoTable(
  element: HTMLElement,
  props: FaifoTableMountProps,
): IslandHandle<FaifoTableMountProps> {
  return mountIsland(
    element,
    props,
    (initial, latest) => {
      requireLocalConfig('FaifoTable', initial.config.manager)
      return createFaifoTableView(initial, undefined, undefined, {
        onSelectionChange: (ids) => latest().onSelectionChange?.(ids),
      })
    },
    { onReplace: (next) => next.onSelectionChange?.([]) },
  )
}

export function mountFaifoGrid(
  element: HTMLElement,
  props: FaifoGridMountProps,
): IslandHandle<FaifoGridMountProps> {
  return mountIsland(element, props, (initial, latest) => {
    if (initial.config.columns.some((column) => column.search != null))
      throw new Error('FaifoGrid mount does not support KetJS column search.')
    return faifoGrid(
      initial,
      (event) => latest().onChange?.(event),
      (cell) => latest().onEditingChange?.(cell),
    )
  })
}
