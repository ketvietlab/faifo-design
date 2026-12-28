/**
 * The class that styles a design-system element. Every element with `data-ui="<hook>"` also
 * carries `fd-<hook>`; the stylesheets select the class and leave the attribute to scripts and
 * tests. The prefix belongs to the design system, so a utility class (`grid`, `table`) and a
 * hook of the same name stay apart.
 */
export const HOOK_CLASS_PREFIX = 'fd-'

export const hookClass = (hook: string): string => `${HOOK_CLASS_PREFIX}${hook}`
