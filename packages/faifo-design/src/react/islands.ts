import { createElement, useEffect, useRef } from 'react'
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
  type SearchFilterMountProps,
} from '../html-islands.ts'

function useIslandHost<Props>(mount: (host: HTMLElement, props: Props) => IslandHandle<Props>, props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const handle = useRef<IslandHandle<Props> | null>(null)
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

  return createElement('div', { ref: host })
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

export function SearchFilterIsland(props: SearchFilterMountProps) {
  return useIslandHost(mountSearchFilter, props)
}

export type {
  FaifoGridMountProps,
  FaifoTableMountProps,
  LightboxMountProps,
  RelationSelectMountProps,
  SearchFilterMountProps,
}
