import type { RenderChild as JSXChild, RenderResult as TemplateResult } from '../../renderer.ts'

export const HOOKS = ['full-screen-page', 'full-screen-page-body'] as const

export type FullScreenPageProps = {
  /** Names the screen: a visually hidden level-one heading. */
  title: string
  /** The application's own screen, laid out by the application; it scrolls its regions itself. */
  body: JSXChild
}

/**
 * An application's own screen shown as the whole screen, edge to edge below the shell's location
 * bar: for example a chat inbox with its own list, thread and composer. The shell becomes exactly
 * one viewport high and the page takes what its bars leave, whatever their height, so the
 * document never scrolls; the body is a flex column whose regions scroll inside. The screen has
 * no page header of its own, so the title is its visually hidden heading.
 */
export const FullScreenPage = (props: FullScreenPageProps): TemplateResult => (
  <section data-ui="full-screen-page" class="fd-full-screen-page">
    <h1 data-ui="visually-hidden" class="fd-visually-hidden">
      {props.title}
    </h1>
    <div data-ui="full-screen-page-body" class="fd-full-screen-page-body">
      {props.body}
    </div>
  </section>
)
