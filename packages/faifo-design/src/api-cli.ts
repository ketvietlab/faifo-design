#!/usr/bin/env node
import { globSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { extractSources } from './api/source.ts'

const help = `Usage: faifo-design-api [--output <file>] <file-or-glob>...

Extract Faifo Design utility CSS from HTML and source files. Quote globs to
expand them inside the CLI. With no --output, CSS is written to stdout.

Options:
  -o, --output <file>   Write CSS to a file
  -h, --help            Show this help
`

function main(): void {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' },
      output: { type: 'string', short: 'o' },
    },
    allowPositionals: true,
  })
  if (values.help) {
    process.stdout.write(help)
    return
  }
  if (!positionals.length) throw new Error('Provide at least one file or glob. See --help.')

  const paths = new Set<string>()
  for (const input of positionals) {
    const matches = statSync(input, { throwIfNoEntry: false })?.isFile() ? [input] : globSync(input)
    const files = matches.filter((path) => statSync(path, { throwIfNoEntry: false })?.isFile())
    if (!files.length) throw new Error(`No files match ${JSON.stringify(input)}.`)
    for (const file of files) paths.add(resolve(file))
  }
  const css = extractSources([...paths].sort().map((path) => readFileSync(path, 'utf8')))
  if (values.output === undefined) process.stdout.write(css)
  else writeFileSync(values.output, css)
}

try {
  main()
} catch (error) {
  console.error(`faifo-design-api: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
