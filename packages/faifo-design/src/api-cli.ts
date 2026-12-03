#!/usr/bin/env node
import { globSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { extractSourceRules } from './api/source.ts'
import { stylesheet } from './api/stylesheet.ts'

const help = `Usage: faifo-design-api [options] <file-or-glob>...

Extract Faifo Design utility CSS from HTML and source files. Quote globs to
expand them inside the CLI. With no --output, CSS is written to stdout.

Options:
  -o, --output <file>   Write CSS to a file
  -w, --watch           Rebuild when inputs change (requires --output)
      --check           Fail if output is missing or stale (requires --output)
  -h, --help            Show this help
`

const pollInterval = 125
const debounceDelay = 250

function scanInputs(inputs: string[], output: string | undefined, allowEmpty: boolean): Map<string, string> {
  const files = new Map<string, string>()
  const outputStat =
    output === undefined ? undefined : statSync(output, { bigint: true, throwIfNoEntry: false })
  for (const input of inputs) {
    const matches = statSync(input, { throwIfNoEntry: false })?.isFile() ? [input] : globSync(input)
    let hasFiles = false
    for (const match of matches) {
      const file = resolve(match)
      if (file === output) continue
      const stat = statSync(file, { bigint: true, throwIfNoEntry: false })
      if (!stat?.isFile() || (stat.dev === outputStat?.dev && stat.ino === outputStat.ino)) continue
      files.set(file, `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeNs}:${stat.ctimeNs}`)
      hasFiles = true
    }
    if (!hasFiles && !allowEmpty) throw new Error(`No files match ${JSON.stringify(input)}.`)
  }
  return files
}

function readIfPresent(file: string): Buffer | undefined {
  try {
    return readFileSync(file)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}

function build(files: Map<string, string>, output: string | undefined, check: boolean, watch: boolean) {
  const start = performance.now()
  const sources: string[] = []
  for (const file of [...files.keys()].sort()) {
    const source = watch ? readIfPresent(file) : readFileSync(file)
    if (source !== undefined) sources.push(source.toString('utf8'))
  }
  const rules = extractSourceRules(sources)
  const css = stylesheet(rules)
  if (output === undefined) {
    process.stdout.write(css)
  } else {
    const changed = !readIfPresent(output)?.equals(Buffer.from(css))
    if (check && changed) throw new Error(`Output is missing or stale: ${output}`)
    if (changed) writeFileSync(output, css)
    if (watch) {
      const classes = rules.length === 1 ? 'class' : 'classes'
      console.error(
        `faifo-design-api: ${rules.length} ${classes} in ${Math.round(performance.now() - start)} ms (${changed ? 'written' : 'unchanged'})`,
      )
    }
  }
}

function watchInputs(inputs: string[], output: string) {
  let files = scanInputs(inputs, output, true)
  build(files, output, false, true)
  let pending: NodeJS.Timeout | undefined
  const poll = setInterval(() => {
    try {
      const next = scanInputs(inputs, output, true)
      if (next.size === files.size && [...files].every(([file, stamp]) => next.get(file) === stamp)) return
      files = next
      clearTimeout(pending)
      pending = setTimeout(() => {
        try {
          build(files, output, false, true)
        } catch (error) {
          fail(error)
          stop(1)
        }
      }, debounceDelay)
    } catch (error) {
      fail(error)
      stop(1)
    }
  }, pollInterval)

  const interrupt = () => stop(130)
  const terminate = () => stop(143)
  function stop(code: number) {
    clearInterval(poll)
    clearTimeout(pending)
    process.off('SIGINT', interrupt)
    process.off('SIGTERM', terminate)
    process.exitCode = code
  }
  process.once('SIGINT', interrupt)
  process.once('SIGTERM', terminate)
}

function fail(error: unknown) {
  console.error(`faifo-design-api: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}

function main() {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      output: { type: 'string', short: 'o' },
      watch: { type: 'boolean', short: 'w' },
      check: { type: 'boolean' },
    },
    allowPositionals: true,
  })
  if (values.help) {
    process.stdout.write(help)
    return
  }
  const mode = values.watch ? '--watch' : values.check ? '--check' : undefined
  if (mode && !values.output) throw new Error(`${mode} requires --output.`)
  if (values.watch && values.check) throw new Error('--watch and --check cannot be combined.')
  if (!positionals.length) throw new Error('Provide at least one file or glob. See --help.')

  const output = values.output === undefined ? undefined : resolve(values.output)
  if (values.watch && output !== undefined) {
    watchInputs(positionals, output)
  } else {
    build(scanInputs(positionals, output, values.check ?? false), output, values.check ?? false, false)
  }
}

try {
  main()
} catch (error) {
  fail(error)
}
