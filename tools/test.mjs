// Runs the tests from source through tsx, so no build output stands between a
// test and the file it names. `npm test` runs every test file; `npm run test:one --
// test/<file>` runs the ones named. Anything after `--` that starts with a dash
// goes to the Node.js test runner.
import { spawnSync } from 'node:child_process'
import { globSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flags = args.filter((arg) => arg.startsWith('-'))
const named = args.filter((arg) => !arg.startsWith('-'))
const files = named.length ? named : globSync('test/*.test.{ts,tsx}', { cwd: root }).sort()
if (!files.length) {
  console.error('No test files matched.')
  process.exit(1)
}
const result = spawnSync(
  join(root, 'node_modules/.bin/tsx'),
  ['--test', '--test-timeout=120000', ...flags, ...files],
  { cwd: root, stdio: 'inherit' },
)
if (result.error) throw result.error
process.exit(result.status ?? 1)
