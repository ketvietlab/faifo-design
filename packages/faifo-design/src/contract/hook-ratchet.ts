/**
 * A ratchet on stylesheets outside the design system that restyle its elements.
 *
 * The design system is the one place a component's look is decided. A host
 * stylesheet that selects `.fd-<hook>` (or `[data-ui="<hook>"]`) and declares on it decides it a
 * second time. Existing cases are written down in a baseline, one list of hooks per
 * file; the check fails when a file restyles a hook its entry does not list, and
 * when an entry lists a hook the file no longer restyles. The baseline can only
 * shrink: the fix for a new entry is a change in the design system, not a line in
 * the baseline. `hookBaselineGrowth` holds that against the target branch, since a
 * change that adds the same pair to a stylesheet and to the baseline passes the
 * ratchet on its own.
 */

import { designSystemHookRestyles } from './layout-audit.ts'

/** File path (as the caller names it) to the hooks it is allowed to keep restyling. */
export type HookBaseline = Readonly<Record<string, readonly string[]>>

export type HookRatchetReport = {
  /** Restyles that the baseline does not allow. */
  added: { file: string; hook: string; line: number; selector: string }[]
  /** Baseline entries whose file no longer restyles the hook. */
  stale: { file: string; hook: string }[]
  /** Pairs found now, in the baseline's shape. */
  current: Record<string, string[]>
}

export const hookRestyleRatchet = (
  stylesheets: readonly { file: string; source: string }[],
  hooks: Iterable<string>,
  baseline: HookBaseline,
): HookRatchetReport => {
  const known = [...hooks]
  const report: HookRatchetReport = { added: [], stale: [], current: {} }
  for (const { file, source } of [...stylesheets].sort((left, right) =>
    left.file.localeCompare(right.file),
  )) {
    const restyles = designSystemHookRestyles(source, known)
    if (restyles.length === 0) continue
    report.current[file] = [...new Set(restyles.map((restyle) => restyle.hook))].sort()
    const allowed = new Set(baseline[file] ?? [])
    for (const restyle of restyles) if (!allowed.has(restyle.hook)) report.added.push({ file, ...restyle })
  }
  for (const [file, listed] of Object.entries(baseline)) {
    const present = new Set(report.current[file] ?? [])
    for (const hook of listed) if (!present.has(hook)) report.stale.push({ file, hook })
  }
  return report
}

/** A failure message naming each file, selector and the fix; empty when the ratchet holds. */
export const formatHookRatchet = (report: HookRatchetReport, baselinePath: string): string => {
  const lines: string[] = []
  if (report.added.length > 0) {
    lines.push('Stylesheets outside the design system restyle a design-system element:')
    for (const { file, hook, line, selector } of report.added)
      lines.push(`  ${file}:${line}  ${hook}  ${selector}`)
    lines.push(
      'Change the component in packages/faifo-design instead (its styles, a variant or a prop), or',
      'style an element the application renders itself. Do not add the pair to the baseline.',
    )
  }
  if (report.stale.length > 0) {
    if (lines.length > 0) lines.push('')
    lines.push(`${baselinePath} lists restyles that are gone; remove these entries so the baseline shrinks:`)
    for (const { file, hook } of report.stale) lines.push(`  ${file}  ${hook}`)
  }
  return lines.join('\n')
}

/** Baseline pairs in `baseline` that the target branch's baseline `base` does not list. */
export const hookBaselineGrowth = (
  baseline: HookBaseline,
  base: HookBaseline,
): { file: string; hook: string }[] => {
  const grown: { file: string; hook: string }[] = []
  for (const [file, listed] of Object.entries(baseline).sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    const allowed = new Set(base[file] ?? [])
    for (const hook of listed) if (!allowed.has(hook)) grown.push({ file, hook })
  }
  return grown
}

/** A failure message for a baseline that grew; empty when it did not. */
export const formatHookBaselineGrowth = (
  grown: readonly { file: string; hook: string }[],
  baselinePath: string,
  baseRef: string,
): string =>
  grown.length === 0
    ? ''
    : [
        `${baselinePath} lists restyles that ${baseRef} does not; the baseline may only shrink:`,
        ...grown.map(({ file, hook }) => `  ${file}  ${hook}`),
        'Remove the restyle and the entry, and change the component in packages/faifo-design instead.',
      ].join('\n')
