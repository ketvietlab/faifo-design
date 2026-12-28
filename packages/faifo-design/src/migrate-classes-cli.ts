#!/usr/bin/env node

// Moves an application to the `fd-` hook classes of Faifo Design 0.9.
//
//   faifo-design-migrate-classes src styles            rewrite the files under these paths
//   faifo-design-migrate-classes --check src styles    write nothing; fail while something is left
//
// Plain tags get `class="fd-<hook>"` beside `data-ui`; stylesheets select the class instead of the
// attribute. Every other place is named, not edited: type-check and read the diff afterwards.
// Selectors in scripts and tests stay: `data-ui` is still in the markup. Only hooks of
// this design system are touched, read from the contract and the stylesheets this package ships.

import { globSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrateCss, migrateMarkup, type Migration } from './codemod/classes.ts'
import { HOOKS } from './contract/index.ts'

const MARKUP = /\.(?:[cm]?[jt]sx?|html?|vue|svelte|astro)$/iu
const STYLES = /\.(?:css|scss|less)$/iu
const SKIPPED = /(?:^|[\\/])(?:node_modules|dist|build|coverage|\.git)(?:[\\/]|$)|\.d\.[cm]?ts$|\.min\.\w+$/u

/** The design system’s hooks: the contract’s list and every class its stylesheets select. */
export const packageHooks = (root = dirname(fileURLToPath(import.meta.url))): Set<string> => {
  const hooks = new Set(HOOKS)
  for (const file of globSync('**/*.css', { cwd: root })) {
    const css = readFileSync(join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//gu, ' ')
    for (const match of css.matchAll(/\.fd-([a-z0-9-]+)/gu)) hooks.add(match[1]!)
  }
  return hooks
}

const migrate = (file: string, source: string, hooks: ReadonlySet<string>): Migration => {
  const isHook = (hook: string) => hooks.has(hook)
  if (STYLES.test(file)) return migrateCss(source, isHook)
  const react = /\.[jt]sx$/iu.test(file) && /from\s+['"](?:react|faifo-design\/react)['"]/u.test(source)
  const markup = migrateMarkup(source, { isHook, react })
  // A <style> element in a page or a component file holds CSS of its own.
  let changes = markup.changes
  const manual = [...markup.manual]
  const result = markup.source.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/giu,
    (_, open: string, css: string, close: string, offset: number) => {
      const migrated = migrateCss(css, isHook)
      const before = markup.source.slice(0, offset + open.length).split('\n').length - 1
      changes += migrated.changes
      manual.push(...migrated.manual.map((change) => ({ ...change, line: change.line + before })))
      return open + migrated.source + close
    },
  )
  return { source: result, changes, manual }
}

const USAGE = 'usage: faifo-design-migrate-classes [--check] <file or directory ...>'

/** Exit code 0 when done, 1 when `--check` finds work left, 2 on a usage error. */
export const runMigrateClasses = (
  argv: readonly string[],
  cwd = process.cwd(),
  hooks: ReadonlySet<string> = packageHooks(),
): { code: number; lines: string[] } => {
  const check = argv.includes('--check')
  const paths = argv.filter((arg) => arg !== '--check')
  if (paths.length === 0 || paths.some((path) => path.startsWith('-'))) return { code: 2, lines: [USAGE] }

  const files = new Set<string>()
  for (const path of paths) {
    const target = resolve(cwd, path)
    const stats = statSync(target, { throwIfNoEntry: false })
    if (!stats) return { code: 2, lines: [`${path}: no such file or directory`] }
    if (!stats.isDirectory()) files.add(target)
    else
      for (const file of globSync('**/*', { cwd: target, exclude: (name) => SKIPPED.test(name) }))
        if (!SKIPPED.test(file) && statSync(join(target, file)).isFile()) files.add(join(target, file))
  }

  const lines: string[] = []
  let changed = 0
  let changes = 0
  let left = 0
  for (const file of [...files].sort()) {
    if (!MARKUP.test(file) && !STYLES.test(file)) continue
    const source = readFileSync(file, 'utf8')
    const result = migrate(file, source, hooks)
    if (result.source !== source) {
      changed++
      changes += result.changes
      if (!check) writeFileSync(file, result.source)
      lines.push(`${relative(cwd, file)}  ${result.changes} change(s)${check ? ' needed' : ''}`)
    }
    for (const { line, reason, text } of result.manual) {
      left++
      lines.push(`${relative(cwd, file)}:${line}  by hand: ${reason}`, `    ${text.slice(0, 160)}`)
    }
  }
  lines.push(
    `migrate classes: ${changes} change(s) in ${changed} file(s)${check ? ' needed' : ''}, ${left} place(s) by hand`,
  )
  return { code: check && (changes > 0 || left > 0) ? 1 : 0, lines }
}

// realpath: an npm bin is a symlink to this file.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const result = runMigrateClasses(process.argv.slice(2))
  for (const line of result.lines) console.log(line)
  process.exit(result.code)
}
