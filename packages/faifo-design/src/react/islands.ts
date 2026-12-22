import { createElement, type Ref, useEffect, useImperativeHandle, useRef } from 'react'
import {
  type FaifoGridMountProps,
  type FaifoTableMountProps,
  type IslandHandle,
  type LightboxMountProps,
  mountFaifoGrid,
  mountFaifoTable,
  mountLightbox,
  mountRelationSelect,
  mountSearchFilter,
  type RelationSelectMountProps,
  type SearchFilterHandle,
  type SearchFilterMountProps,
} from '../html-islands.ts'

function useIslandHandle<Props, Handle extends IslandHandle<Props>>(
  mount: (host: HTMLElement, props: Props) => Handle,
  props: Props,
) {
  const host = useRef<HTMLDivElement>(null)
  const handle = useRef<Handle | null>(null)
  const committedProps = useRef(props)

  useEffect(() => {
    committedProps.current = props
    handle.current?.update(props)
  }, [props])

  useEffect(() => {
    if (!host.current) return
    const instance = mount(host.current, committedProps.current)
    handle.current = instance
    return () => {
      handle.current = null
      instance.destroy()
    }
  }, [mount])

  return { element: createElement('div', { ref: host }), handle }
}

function useIslandHost<Props>(mount: (host: HTMLElement, props: Props) => IslandHandle<Props>, props: Props) {
  return useIslandHandle(mount, props).element
}

export function FaifoGridIsland(props: FaifoGridMountProps) {
  return useIslandHost(mountFaifoGrid, props)
}

export function FaifoTableIsland(props: FaifoTableMountProps) {
  return useIslandHost(mountFaifoTable, props)
}

export function LightboxIsland(props: LightboxMountProps) {
  return useIslandHost(mountLightbox, props)
}

export function RelationSelectIsland(props: RelationSelectMountProps) {
  return useIslandHost(mountRelationSelect, props)
}

/** `ref` receives `pending` and `cancel` of the mounted bar. */
export type SearchFilterIslandProps = SearchFilterMountProps & {
  ref?: Ref<Pick<SearchFilterHandle, 'pending' | 'cancel'>>
}

export function SearchFilterIsland({ ref, ...props }: SearchFilterIslandProps) {
  const { element, handle } = useIslandHandle(mountSearchFilter, props)
  useImperativeHandle(
    ref,
    () => ({
      pending: () => handle.current?.pending() ?? false,
      cancel: () => handle.current?.cancel() ?? false,
    }),
    [handle],
  )
  return element
}

export type {
  FaifoGridMountProps,
  FaifoTableMountProps,
  LightboxMountProps,
  RelationSelectMountProps,
  SearchFilterMountProps,
}
