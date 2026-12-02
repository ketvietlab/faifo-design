// The commit-time checks for this repository, and the one place that says when each runs.
//
// A check runs when a changed path is one of its inputs. Biome reads the working
// tree, not the index: stage whole files. Anything that needs a build or the test
// suite stays with the author's focused run and the promotion gate.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/** @typedef {'biome' | 'node'} Program */
/** @typedef {{ name: string, program: Program, args: string[] }} Check */

const SOURCE = /\.(?:[cm]?[jt]sx?)$/u

/** Every path `tools/design-system-inventory.mjs` reads. */
export const INVENTORY_INPUTS = ['packages/faifo-design/', 'test/', 'tools/design-system-inventory.mjs']

/**
 * Governance reads the design-system source and every source file outside it,
 * because a deep `faifo-design/...` import can appear anywhere.
 *
 * @param {string} path
 */
const governanceInput = (path) =>
  path.startsWith('packages/faifo-design/') ||
  SOURCE.test(path) ||
  path === 'tools/design-system-governance.mjs'

/**
 * The checks a set of changes needs, in the order they run.
 *
 * @param {readonly string[]} changes paths relative to the repository, deleted ones included
 * @param {{ all?: boolean, exists?: (path: string) => boolean }} [options]
 * @returns {Check[]}
 */
export function planChecks(changes, { all = false, exists = existsSync } = {}) {
  const present = changes.filter((path) => exists(path))
  /** @type {Check[]} */
  const checks = []
  if (all || present.length) {
    const files = all ? [] : ['--no-errors-on-unmatched', ...present]
    checks.push({ name: 'formatting', program: 'biome', args: ['format', ...files] })
    checks.push({ name: 'lint', program: 'biome', args: ['lint', ...files] })
  }
  if (all || changes.some((path) => INVENTORY_INPUTS.some((input) => path.startsWith(input))))
    checks.push({
      name: 'design-system inventory',
      program: 'node',
      args: ['tools/design-system-inventory.mjs', '--check'],
    })
  if (all || changes.some(governanceInput))
    checks.push({
      name: 'design-system governance',
      program: 'node',
      args: ['tools/design-system-governance.mjs'],
    })
  return checks
}

/**
 * A hook in a linked worktree inherits `GIT_DIR` without `GIT_WORK_TREE`, and Git
 * then takes the working directory for the top of the tree. Git finds the
 * repository from the working directory instead; the index the commit is being
 * built from is kept, resolved first because it may be relative.
 *
 * @param {NodeJS.ProcessEnv} env
 * @param {string} cwd where the hook started
 * @returns {NodeJS.ProcessEnv}
 */
export function hookEnvironment(env, cwd) {
  const { GIT_DIR, GIT_WORK_TREE, GIT_PREFIX, ...rest } = env
  if (rest.GIT_INDEX_FILE) rest.GIT_INDEX_FILE = resolve(cwd, rest.GIT_INDEX_FILE)
  return rest
}

/** Staged paths, deletions and both sides of a rename included. */
export function stagedChanges() {
  const listed = spawnSync(
    'git',
    ['diff', '--cached', '--name-only', '--no-renames', '--diff-filter=ACMRD', '-z'],
    { encoding: 'utf8', env: process.env },
  )
  if (listed.error) throw listed.error
  if (listed.status !== 0) throw new Error(listed.stderr)
  return listed.stdout.split('\0').filter(Boolean)
}

/**
 * Runs every check, so one commit attempt reports every failure.
 *
 * @param {readonly Check[]} checks
 */
export function runChecks(checks) {
  const biome = 'node_modules/.bin/biome'
  if (checks.some((check) => check.program === 'biome') && !existsSync(biome)) {
    console.error(`pre-commit: ${biome} is missing; run \`npm ci\` first`)
    return false
  }
  let passed = true
  for (const check of checks) {
    console.log(`pre-commit: ${check.name}`)
    const program = check.program === 'biome' ? biome : process.execPath
    const result = spawnSync(program, check.args, { stdio: 'inherit', env: process.env })
    if (result.error) throw result.error
    if (result.status !== 0) passed = false
  }
  if (!passed)
    console.error(
      'pre-commit: fix the failures above (`npm run format` rewrites formatting), then stage again',
    )
  return passed
}

if (process.argv[1]?.endsWith('precommit.mjs')) {
  const mode = process.argv[2] ?? '--staged'
  if (mode !== '--staged' && mode !== '--all') {
    console.error('usage: node tools/precommit.mjs [--staged | --all]')
    process.exit(2)
  }
  process.env = hookEnvironment(process.env, process.cwd())
  const checks = mode === '--all' ? planChecks([], { all: true }) : planChecks(stagedChanges())
  process.exit(runChecks(checks) ? 0 : 1)
}
