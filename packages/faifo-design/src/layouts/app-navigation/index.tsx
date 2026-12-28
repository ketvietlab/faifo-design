import { each, type RenderChild as JSXChild, type RenderResult as TemplateResult } from '../../renderer.ts'
import { Icon } from '../../primitives/icon/index.tsx'
import {
  iconChevronLeft,
  iconChevronRight,
  iconMenu,
  iconSearch,
  iconX,
} from '../../primitives/icon/symbols.generated.ts'
import { NavigationLayer } from './layer.tsx'

export const HOOKS = [
  'app-navigation',
  'navigation-trigger',
  'navigation-toggle',
  'navigation-trigger-icon',
  'navigation-trigger-identity',
  'navigation-trigger-label',
  'navigation-layer',
  'navigation-backdrop',
  'navigation-drawer',
  'navigation-header',
  'navigation-identity',
  'navigation-context',
  'navigation-close',
  'navigation-groups',
  'navigation-group',
  'navigation-group-label',
  'navigation-items',
  'navigation-supplementary',
  'navigation-item',
  'navigation-branch',
  'navigation-branch-trigger',
  'navigation-children',
  'navigation-item-leading',
  'navigation-item-copy',
  'navigation-item-label',
  'navigation-item-description',
  'navigation-item-count',
  'navigation-footer',
  'navigation-tools',
  'navigation-search-toggle',
  'navigation-search',
  'navigation-search-input',
  'navigation-search-empty',
  'navigation-collapse',
] as const

export type NavigationToolsProps = {
  searchLabel: string
  searchPlaceholder: string
  emptyLabel: string
  collapseLabel: string
}

type NavigationItemBase = {
  id: string
  label: string
  leading?: JSXChild
  description?: string
  count?: number
}

export type NavigationItemData = NavigationItemBase &
  (
    | { href: string; active?: boolean; children?: never; expanded?: never }
    | { href?: never; active?: never; children: readonly NavigationItemData[]; expanded?: boolean }
  )

export type NavigationGroupData = {
  /** False allows multiple branches to remain open, including nested branches. */
  exclusive?: boolean
  id: string
  label?: string
  items: readonly NavigationItemData[]
  /**
   * Branches without their own leading icon show a caret in the leading column that turns
   * when the branch opens. Suits long lists of collapsed sections, such as API references.
   */
  caret?: boolean
}

export type AppNavigationProps = {
  id: string
  label: string
  identity?: JSXChild
  /** A topbar may provide NavigationToggle while this component owns the drawer. */
  externalTrigger?: boolean
  groups: readonly NavigationGroupData[]
  context?: JSXChild
  supplementary?: JSXChild
  footer?: JSXChild
  navigationSlot?: string
  menuLabel?: string
  closeLabel?: string
  open?: boolean
  tools?: NavigationToolsProps
}

export const NavigationTrigger = (props: {
  controls: string
  label: string
  identity?: JSXChild
  open?: boolean
}): TemplateResult => (
  <summary
    data-ui="navigation-trigger"
    class="fd-navigation-trigger"
    aria-controls={props.controls}
    data-open={props.open === true ? 'true' : 'false'}
  >
    <span data-ui="navigation-trigger-icon" class="fd-navigation-trigger-icon" aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
    <span data-ui="navigation-trigger-identity" class="fd-navigation-trigger-identity">
      {props.identity}
    </span>
    <span data-ui="navigation-trigger-label" class="fd-navigation-trigger-label">
      {props.label}
    </span>
  </summary>
)

export const NavigationHeader = (props: {
  identity?: JSXChild
  context?: JSXChild
  closeLabel: string
  searchId?: string
  controls?: string
  tools?: NavigationToolsProps
}): TemplateResult => (
  <header
    data-ui="navigation-header"
    class="fd-navigation-header"
    data-has-tools={props.tools ? 'true' : null}
  >
    <div>
      {props.identity !== undefined && (
        <div data-ui="navigation-identity" class="fd-navigation-identity">
          {props.identity}
        </div>
      )}
      {props.context !== undefined && (
        <div data-ui="navigation-context" class="fd-navigation-context">
          {props.context}
        </div>
      )}
    </div>
    {props.tools && (
      <div data-ui="navigation-tools" class="fd-navigation-tools">
        <button
          type="button"
          data-ui="navigation-search-toggle"
          class="fd-navigation-search-toggle"
          aria-label={props.tools.searchLabel}
          aria-controls={props.searchId}
          aria-expanded="false"
        >
          <Icon icon={iconSearch} />
        </button>
        <button
          type="button"
          data-ui="navigation-collapse"
          class="fd-navigation-collapse"
          aria-label={props.tools.collapseLabel}
          aria-controls={props.controls}
          aria-expanded="true"
        >
          <Icon icon={iconChevronLeft} />
        </button>
      </div>
    )}
    <button
      data-ui="navigation-close"
      class="fd-navigation-close"
      type="button"
      aria-label={props.closeLabel}
    >
      <Icon icon={iconX} size="small" />
    </button>
  </header>
)

const NavigationItemContent = (props: { item: NavigationItemData; caret?: boolean }): TemplateResult => (
  <>
    {props.item.leading !== undefined ? (
      <span data-ui="navigation-item-leading" class="fd-navigation-item-leading" aria-hidden="true">
        {props.item.leading}
      </span>
    ) : (
      props.caret === true && (
        <span
          data-ui="navigation-item-leading"
          class="fd-navigation-item-leading"
          data-caret="true"
          aria-hidden="true"
        >
          <Icon icon={iconChevronRight} size="small" />
        </span>
      )
    )}
    <span data-ui="navigation-item-copy" class="fd-navigation-item-copy">
      <span data-ui="navigation-item-label" class="fd-navigation-item-label">
        {props.item.label}
      </span>
      {props.item.description !== undefined && (
        <span data-ui="navigation-item-description" class="fd-navigation-item-description">
          {props.item.description}
        </span>
      )}
    </span>
    {props.item.count !== undefined && (
      <span data-ui="navigation-item-count" class="fd-navigation-item-count">
        {String(props.item.count)}
      </span>
    )}
  </>
)

const hasActiveItem = (item: NavigationItemData): boolean =>
  item.active === true || item.children?.some(hasActiveItem) === true

const renderNavigationItem = (
  props: NavigationItemData,
  branchGroup: string | null,
  level: number,
  caret = false,
): TemplateResult => {
  if (props.children !== undefined) {
    const open = props.expanded === true || hasActiveItem(props)
    return (
      <details
        data-ui="navigation-branch"
        class="fd-navigation-branch"
        data-level={String(level)}
        name={branchGroup}
        open={open}
      >
        <summary data-ui="navigation-branch-trigger" class="fd-navigation-branch-trigger">
          <NavigationItemContent item={props} caret={caret} />
        </summary>
        <div data-ui="navigation-children" class="fd-navigation-children" data-level={String(level + 1)}>
          {each(
            props.children,
            (item) => item.id,
            (item) =>
              renderNavigationItem(
                item,
                branchGroup === null ? null : `${props.id}-branches`,
                level + 1,
                caret,
              ),
          )}
        </div>
      </details>
    )
  }
  return (
    <a
      data-ui="navigation-item"
      class="fd-navigation-item"
      data-active={props.active === true ? 'true' : null}
      data-level={String(level)}
      href={props.href}
      aria-current={props.active === true ? 'page' : null}
    >
      <NavigationItemContent item={props} />
    </a>
  )
}

export const NavigationItem = (props: NavigationItemData): TemplateResult => (
  <>{renderNavigationItem(props, `${props.id}-root-branches`, 1)}</>
)

export const NavigationGroup = (props: NavigationGroupData & { branchGroup?: string }): TemplateResult => (
  <section
    data-ui="navigation-group"
    class="fd-navigation-group"
    aria-labelledby={props.label ? `${props.id}-label` : null}
  >
    {props.label !== undefined && (
      <h2 data-ui="navigation-group-label" class="fd-navigation-group-label" id={`${props.id}-label`}>
        {props.label}
      </h2>
    )}
    <div data-ui="navigation-items" class="fd-navigation-items">
      {each(
        props.items,
        (item) => item.id,
        (item) =>
          renderNavigationItem(
            item,
            props.exclusive === false ? null : (props.branchGroup ?? `${props.id}-branches`),
            1,
            props.caret === true,
          ),
      )}
    </div>
  </section>
)

export const NavigationDrawer = (props: {
  id: string
  label: string
  identity?: JSXChild
  groups: readonly NavigationGroupData[]
  context?: JSXChild
  supplementary?: JSXChild
  footer?: JSXChild
  navigationSlot?: string
  closeLabel: string
  tools?: NavigationToolsProps
}): TemplateResult => (
  <NavigationLayer id={props.id} label={props.label} closeLabel={props.closeLabel}>
    <NavigationHeader
      identity={props.identity}
      context={props.context}
      closeLabel={props.closeLabel}
      tools={props.tools}
      searchId={`${props.id}-search`}
      controls={props.id}
    />
    {props.tools && (
      <div data-ui="navigation-search" class="fd-navigation-search" id={`${props.id}-search`} hidden>
        <input
          type="search"
          data-ui="navigation-search-input"
          class="fd-navigation-search-input"
          aria-label={props.tools.searchLabel}
          placeholder={props.tools.searchPlaceholder}
          autocomplete="off"
        />
        <p
          data-ui="navigation-search-empty"
          class="fd-navigation-search-empty"
          role="status"
          aria-live="polite"
          hidden
        >
          {props.tools.emptyLabel}
        </p>
      </div>
    )}
    <nav
      data-ui="navigation-groups"
      class="fd-navigation-groups"
      aria-label={props.label}
      data-ket-slot={props.navigationSlot}
    >
      {each(
        props.groups,
        (group) => group.id,
        (group) => (
          <NavigationGroup {...group} id={`${props.id}-${group.id}`} branchGroup={`${props.id}-branches`} />
        ),
      )}
      {props.supplementary !== undefined && (
        <div data-ui="navigation-supplementary" class="fd-navigation-supplementary">
          {props.supplementary}
        </div>
      )}
    </nav>
    {props.footer !== undefined && (
      <footer data-ui="navigation-footer" class="fd-navigation-footer">
        {props.footer}
      </footer>
    )}
  </NavigationLayer>
)

export const AppNavigation = (props: AppNavigationProps): TemplateResult => {
  const drawerId = `${props.id}-drawer`
  const closeLabel = props.closeLabel ?? 'Close navigation'
  return (
    <details
      data-ui="app-navigation"
      class="fd-app-navigation"
      data-navigation-id={props.id}
      data-external-trigger={props.externalTrigger ? 'true' : null}
      data-has-tools={props.tools ? 'true' : null}
      open={props.open === true}
    >
      <NavigationTrigger
        controls={drawerId}
        label={props.menuLabel ?? 'Menu'}
        identity={props.identity}
        open={props.open}
      />
      <NavigationDrawer
        id={drawerId}
        label={props.label}
        identity={props.identity}
        groups={props.groups}
        context={props.context}
        supplementary={props.supplementary}
        footer={props.footer}
        navigationSlot={props.navigationSlot}
        closeLabel={closeLabel}
        tools={props.tools}
      />
    </details>
  )
}

export const NavigationToggle = (props: { controls: string; label: string }): TemplateResult => (
  <button
    data-ui="navigation-toggle"
    class="fd-navigation-toggle"
    type="button"
    aria-controls={props.controls}
    aria-label={props.label}
    aria-expanded="false"
  >
    <Icon icon={iconMenu} />
  </button>
)
