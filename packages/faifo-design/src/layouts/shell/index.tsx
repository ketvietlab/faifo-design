import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'
import { Button } from '../../primitives/actions/index.tsx'
import { Icon, type IconSource } from '../../primitives/icon/index.tsx'
import {
  iconChevronRight,
  iconCircleHelp,
  iconSearch,
  iconSettings,
} from '../../primitives/icon/symbols.generated.ts'
import { Menu, type MenuEntry } from '../../interactions/menu/index.tsx'
import { NavigationHeader, NavigationTrigger, type NavigationToolsProps } from '../app-navigation/index.tsx'
import { NavigationLayer } from '../app-navigation/layer.tsx'
import { ModalSheet } from '../../patterns/modal-sheet/index.tsx'
import { pageIdentity, pageIdentityContent, type PageIdentityProps } from '../page-identity/index.tsx'
import type { BodySlot } from '../body-slot.ts'

export const HOOKS = [
  'app-shell',
  'app-switcher',
  'app-switcher-brand',
  'app-switcher-expand',
  'app-switcher-list',
  'app-switcher-item',
  'app-switcher-tooltip',
  'app-switcher-footer',
  'app-switcher-help',
  'app-switcher-help-slot',
  'app-switcher-settings',
  'app-switcher-settings-link',
  'app-shell-topbar',
  'app-topbar',
  'app-location-bar',
  'app-location-context',
  'app-brand',
  'app-topbar-brand',
  'app-topbar-context',
  'global-search-trigger',
  'global-search-trigger-label',
  'global-search-shortcut',
  'global-search-dialog',
  'global-search',
  'global-search-input',
  'global-search-submit',
  'app-sidebar',
  'app-main',
  'app-main-layout',
  'app-main-content',
  'app-right-rail-tools',
  'app-right-rail',
  'page',
  'page-context',
  'page-header',
  'page-heading',
  'page-eyebrow',
  'page-title-row',
  'page-title',
  'page-subline',
  'page-status',
  'page-actions',
  'page-meta',
  'page-body',
  'record-canvas',
  'record-content',
  'record-section',
  'record-section-title',
] as const

export type AppSwitcherItem = {
  id: string
  label: string
  href?: string
  /**
   * Load a new document (`data-ket-reload`) when the destination needs to replace the shell.
   * All app links open in the current tab by default.
   */
  sameTab?: boolean
  /** An app without a destination is informative and cannot be opened. */
  unavailableLabel?: string
  /** Icon data from `faifo-design/icons`, or a registered name. */
  icon: IconSource
}

export type AppSwitcherProps = {
  label: string
  /** @deprecated App links open in the current tab and use the app name as their label. */
  newTabLabel?: string
  brand?: { label: string; href: string; image: string; darkImage?: string }
  navigation?: { controls: string; label: string; tools?: NavigationToolsProps }
  helpLabel?: string
  /**
   * A fragment slot around Help, for a host whose navigation swaps the content and keeps the rail:
   * each screen names its own guide, so the host sends Help again with the content it navigates to.
   */
  helpSlot?: string
  /**
   * Settings beside Help: a menu of `items`, or, with `href`, a link to the
   * settings page that gathers every module's configuration. `current` marks
   * that page as open.
   */
  settings?:
    | { id: string; label: string; items: readonly MenuEntry[]; href?: never; current?: never }
    | { id: string; label: string; href: string; current?: boolean; items?: never }
  activeId: string
  items: readonly AppSwitcherItem[]
}

/** The same screen-owned HelpDrawer trigger for Suite rails and standalone app navigation. */
export const AppSwitcherHelp = (props: { label: string }): TemplateResult => (
  <button type="button" data-ui="app-switcher-help" class="fd-app-switcher-help" aria-label={props.label}>
    <Icon icon={iconCircleHelp} />
    <span data-ui="app-switcher-tooltip" class="fd-app-switcher-tooltip" aria-hidden="true">
      {props.label}
    </span>
  </button>
)

/** Persistent app navigation; destinations and translated names belong to the host. */
export const AppSwitcher = (props: AppSwitcherProps): TemplateResult => (
  <nav data-ui="app-switcher" class="fd-app-switcher" aria-label={props.label}>
    {props.brand && (
      <div data-ui="app-switcher-brand" class="fd-app-switcher-brand">
        <AppBrand {...props.brand} variant="mark" />
      </div>
    )}
    {props.navigation && (
      <button
        type="button"
        data-ui="app-switcher-expand"
        class="fd-app-switcher-expand"
        aria-controls={props.navigation.controls}
        aria-label={props.navigation.label}
        aria-expanded="true"
      >
        <Icon icon={iconChevronRight} />
        <span data-ui="app-switcher-tooltip" class="fd-app-switcher-tooltip" aria-hidden="true">
          {props.navigation.label}
        </span>
      </button>
    )}
    <div data-ui="app-switcher-list" class="fd-app-switcher-list">
      {props.items.map((item) => (
        <a
          data-ui="app-switcher-item"
          class="fd-app-switcher-item"
          data-app-id={item.id}
          data-active={item.id === props.activeId ? 'true' : null}
          aria-current={item.id === props.activeId ? 'page' : null}
          role={item.href ? undefined : 'link'}
          aria-disabled={item.href ? null : 'true'}
          tabindex={item.href ? null : '0'}
          aria-label={item.href ? item.label : `${item.label} · ${item.unavailableLabel ?? item.label}`}
          title={item.label}
          href={item.href}
          data-ket-reload={item.href && item.sameTab ? '' : null}
        >
          <Icon icon={item.icon} />
          <span data-ui="app-switcher-tooltip" class="fd-app-switcher-tooltip" aria-hidden="true">
            {item.href ? item.label : `${item.label} · ${item.unavailableLabel ?? item.label}`}
          </span>
        </a>
      ))}
    </div>
    <footer data-ui="app-switcher-footer" class="fd-app-switcher-footer">
      {props.helpSlot ? (
        <div
          data-ui="app-switcher-help-slot"
          class="fd-app-switcher-help-slot"
          data-ket-slot={props.helpSlot}
        >
          {props.helpLabel && <AppSwitcherHelp label={props.helpLabel} />}
        </div>
      ) : (
        props.helpLabel && <AppSwitcherHelp label={props.helpLabel} />
      )}
      {props.settings?.href !== undefined && (
        <div data-ui="app-switcher-settings" class="fd-app-switcher-settings">
          <a
            data-ui="app-switcher-settings-link"
            class="fd-app-switcher-settings-link"
            id={props.settings.id}
            href={props.settings.href}
            aria-label={props.settings.label}
            aria-current={props.settings.current ? 'page' : null}
            data-active={props.settings.current ? 'true' : null}
          >
            <Icon icon={iconSettings} />
            <span data-ui="app-switcher-tooltip" class="fd-app-switcher-tooltip" aria-hidden="true">
              {props.settings.label}
            </span>
          </a>
        </div>
      )}
      {props.settings?.items !== undefined && (
        <div data-ui="app-switcher-settings" class="fd-app-switcher-settings">
          <Menu
            id={props.settings.id}
            label={props.settings.label}
            items={props.settings.items}
            placement="right"
            trigger={
              <>
                <Icon icon={iconSettings} />
                <span data-ui="app-switcher-tooltip" class="fd-app-switcher-tooltip" aria-hidden="true">
                  {props.settings.label}
                </span>
              </>
            }
          />
        </div>
      )}
    </footer>
  </nav>
)

export const AppShell = (props: {
  applications?: AppSwitcherProps
  topbar?: JSXChild
  location?: JSXChild
  /** Pass false to omit the sidebar and its layout track. */
  sidebar: JSXChild | false
  /** Drawer options for sidebar: false with applications. The default ID assumes one shell per document. */
  mobileApplications?: { id?: string; openLabel?: string; closeLabel?: string }
  main: JSXChild
  rightRail?: JSXChild
  /** A document-unique ID for the context panel and its overlay toggle. */
  rightRailId?: string
  /** Translated names for the context panel and its toggle. */
  rightRailLabels?: { panel: string; open: string; close: string }
  mode?: 'viewport' | 'embedded'
}): TemplateResult => {
  const standalone = props.applications === undefined
  const hasSidebar = props.sidebar !== false
  const mobileDrawerId = props.mobileApplications?.id ?? 'app-shell-applications'
  const closeApplications = props.mobileApplications?.closeLabel ?? 'Close applications'
  const useLocationAsTopbar = standalone && props.topbar === undefined
  const topbar = useLocationAsTopbar ? props.location : props.topbar
  const location = useLocationAsTopbar ? undefined : props.location
  const labels = props.rightRailLabels ?? { panel: 'Context', open: 'Open context', close: 'Close context' }
  const content =
    props.rightRail === undefined ? (
      <>
        {location}
        {props.main}
      </>
    ) : (
      <div data-ui="app-main-layout" class="fd-app-main-layout">
        <div data-ui="app-right-rail-tools" class="fd-app-right-rail-tools" data-close-label={labels.close}>
          <Button label={labels.open} size="compact" expanded={false} controls={props.rightRailId} />
        </div>
        <div data-ui="app-main-content" class="fd-app-main-content">
          {location}
          {props.main}
        </div>
        <section
          data-ui="app-right-rail"
          class="fd-app-right-rail"
          id={props.rightRailId}
          aria-label={labels.panel}
          tabIndex={-1}
        >
          {props.rightRail}
        </section>
      </div>
    )
  return (
    <div
      data-ui="app-shell"
      class="fd-app-shell"
      data-has-applications={standalone ? 'false' : null}
      data-has-sidebar={hasSidebar ? null : 'false'}
      data-has-right-rail={String(props.rightRail !== undefined)}
      data-has-location={props.location !== undefined ? 'true' : null}
      data-has-topbar={topbar !== undefined ? 'true' : null}
      data-mode={props.mode ?? 'viewport'}
    >
      {!hasSidebar && props.applications && (
        <details data-ui="app-navigation" class="fd-app-navigation" data-variant="applications">
          <NavigationTrigger
            controls={mobileDrawerId}
            label={props.mobileApplications?.openLabel ?? 'Switch applications'}
          />
          <NavigationLayer
            id={mobileDrawerId}
            label={props.applications.label}
            closeLabel={closeApplications}
          >
            <NavigationHeader identity={props.applications.label} closeLabel={closeApplications} />
          </NavigationLayer>
        </details>
      )}
      {props.applications && <AppSwitcher {...props.applications} />}
      {topbar !== undefined && (
        <div data-ui="app-shell-topbar" class="fd-app-shell-topbar">
          {topbar}
        </div>
      )}
      {hasSidebar && (
        <aside data-ui="app-sidebar" class="fd-app-sidebar">
          {props.sidebar}
        </aside>
      )}
      {props.mode === 'embedded' ? (
        <div data-ui="app-main" class="fd-app-main">
          {content}
        </div>
      ) : (
        <main data-ui="app-main" class="fd-app-main">
          {content}
        </main>
      )}
    </div>
  )
}

export const AppBrand = (props: {
  label: string
  href: string
  image?: string
  darkImage?: string
  imageFit?: 'contain' | 'cover'
  /** Show the symbol at the start of a three-to-one brand lockup. */
  variant?: 'mark'
}): TemplateResult => (
  <a
    data-ui="app-brand"
    class="fd-app-brand"
    data-image-fit={props.imageFit}
    data-variant={props.variant}
    href={props.href}
    aria-label={props.label}
  >
    {props.image ? (
      <img src={props.image} alt={props.label} data-appearance={props.darkImage ? 'light' : undefined} />
    ) : (
      props.label
    )}
    {props.darkImage && <img src={props.darkImage} alt={props.label} data-appearance="dark" />}
  </a>
)

/** Application identity and a compact launcher for a native GET search dialog. */
export const AppTopbar = (props: {
  brand?: { label: string; href: string; image?: string }
  /** A location strip stays inside the main column, beside the sidebar identity. */
  location?: JSXChild
  navigation?: JSXChild
  context?: JSXChild
  tools?: JSXChild
  search: {
    /** A direct search workspace needs no native dialog/template or noscript copy. */
    mode?: 'dialog' | 'link'
    id?: string
    action: string
    label: string
    triggerLabel?: string
    closeLabel?: string
    placeholder: string
    submitLabel: string
    query?: string
    locale?: string
  }
}): TemplateResult => {
  const id = props.search.id ?? 'app-global-search'
  const href = `${props.search.action}${props.search.action.includes('?') ? '&' : '?'}${props.search.locale ? `lang=${encodeURIComponent(props.search.locale)}&` : ''}q=${encodeURIComponent(props.search.query ?? '')}`
  const form = (
    <form
      data-ui="global-search"
      class="fd-global-search"
      role="search"
      aria-label={props.search.label}
      action={props.search.action}
      method="get"
    >
      {props.search.locale ? <input type="hidden" name="lang" value={props.search.locale} /> : null}
      <input
        data-ui="global-search-input"
        class="fd-global-search-input"
        type="search"
        name="q"
        value={props.search.query ?? ''}
        placeholder={props.search.placeholder}
        aria-label={props.search.label}
        autocomplete="off"
        maxlength={200}
      />
      <button
        data-ui="global-search-submit"
        class="fd-global-search-submit"
        type="submit"
        aria-label={props.search.submitLabel}
        title={props.search.submitLabel}
      >
        <Icon icon={iconSearch} />
      </button>
    </form>
  )
  return (
    <>
      <header
        data-ui={props.location !== undefined ? 'app-location-bar' : 'app-topbar'}
        class={props.location !== undefined ? 'fd-app-location-bar' : 'fd-app-topbar'}
      >
        {props.navigation}
        {props.brand && (
          <a
            data-ui="app-topbar-brand"
            class="fd-app-topbar-brand"
            href={props.brand.href}
            aria-label={props.brand.label}
          >
            {props.brand.image ? <img src={props.brand.image} alt={props.brand.label} /> : props.brand.label}
          </a>
        )}
        {props.location !== undefined && (
          <div data-ui="app-location-context" class="fd-app-location-context">
            {props.location}
          </div>
        )}
        {props.context != null && (
          <div data-ui="app-topbar-context" class="fd-app-topbar-context">
            {props.context}
          </div>
        )}
        <a
          data-ui="global-search-trigger"
          class="fd-global-search-trigger"
          href={href}
          aria-label={props.search.label}
          aria-haspopup={props.search.mode === 'link' ? null : 'dialog'}
          aria-controls={props.search.mode === 'link' ? null : id}
          aria-expanded={props.search.mode === 'link' ? null : 'false'}
          title={props.search.label}
        >
          <Icon icon={iconSearch} />
          <span data-ui="global-search-trigger-label" class="fd-global-search-trigger-label">
            {props.search.triggerLabel ?? props.search.label}
          </span>
          <kbd data-ui="global-search-shortcut" class="fd-global-search-shortcut" hidden>
            Ctrl K
          </kbd>
        </a>
        {props.tools}
      </header>
      {props.search.mode !== 'link' && (
        <dialog
          data-ui="global-search-dialog"
          class="fd-global-search-dialog"
          id={id}
          aria-labelledby={`${id}-sheet-title`}
        >
          {form}
          <template>
            <ModalSheet
              id={`${id}-sheet`}
              title={props.search.label}
              closeLabel={props.search.closeLabel ?? 'Close'}
              mode="client"
              presentation="dialog"
              dialogSemantics="parent"
              body={null}
            />
          </template>
        </dialog>
      )}
      {props.search.mode !== 'link' && <noscript>{form}</noscript>}
    </>
  )
}

export type PageHeaderProps = Omit<PageIdentityProps, 'context' | 'description'>

export const PageHeader = (props: PageHeaderProps): TemplateResult => (
  <header data-ui="page-header" class="fd-page-header" data-faifo-page-identity="header">
    {pageIdentityContent('page', props)}
  </header>
)

export type PageProps = Omit<PageIdentityProps, 'description'> & {
  body: JSXChild
}

export const Page = (props: Omit<PageProps, 'body'> & BodySlot): TemplateResult => {
  const { body, children, ...identity } = props
  return (
    <section data-ui="page" class="fd-page">
      {pageIdentity('page', identity)}
      <div data-ui="page-body" class="fd-page-body">
        {body !== undefined ? body : children}
      </div>
    </section>
  )
}

export const RecordCanvas = (props: { body: JSXChild }): TemplateResult => (
  <div data-ui="record-canvas" class="fd-record-canvas">
    <div data-ui="record-content" class="fd-record-content">
      {props.body}
    </div>
  </div>
)

export const RecordSection = (props: { body: JSXChild; title?: string | null }): TemplateResult => (
  <section data-ui="record-section" class="fd-record-section">
    {!!props.title && (
      <h2 data-ui="record-section-title" class="fd-record-section-title">
        {props.title}
      </h2>
    )}
    {props.body}
  </section>
)
