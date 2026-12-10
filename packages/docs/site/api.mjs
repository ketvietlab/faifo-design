// Reads the public API of faifo-design from its source with the TypeScript checker.
//
// Every export of packages/faifo-design/src/index.ts becomes one entry: a component
// with its props, a function with its parameters, a constant, or a type with its
// members. Names, optionality, types and descriptions come from the declarations and
// their JSDoc, so a page cannot describe a prop the code does not have.
//
// `typescript/unstable/sync` is the checker API of TypeScript 7. It is pinned by the
// lockfile; test/api.test.mjs holds the shapes this file relies on.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { API, SignatureKind, SymbolFlags } from 'typescript/unstable/sync'
import { SyntaxKind } from 'typescript/unstable/ast'

// ket-view bundles page modules into a temporary file before importing them, so this
// file's own location says nothing. The repository is found from the working directory,
// which is the docs package for every script and the repository root for none of them.
const findRepositoryRoot = () => {
  let directory = resolve(process.cwd())
  for (;;) {
    if (existsSync(join(directory, 'packages/faifo-design/package.json'))) return directory
    const parent = dirname(directory)
    if (parent === directory) throw new Error('Run this from inside the faifo-design repository.')
    directory = parent
  }
}

export const repositoryRoot = findRepositoryRoot()
export const packageRoot = join(repositoryRoot, 'packages/faifo-design')
const entryFile = join(packageRoot, 'src/index.ts')

/**
 * @typedef {{ name: string, required: boolean, type: string, description: string, defaultValue: string | null, deprecated: string | null }} ApiMember
 * @typedef {{ name: string, optional: boolean, type: string }} ApiParameter
 * @typedef {{
 *   name: string,
 *   kind: 'component' | 'function' | 'constant' | 'type',
 *   source: string,
 *   description: string,
 *   deprecated: string | null,
 *   signature: string,
 *   propsType: string | null,
 *   members: ApiMember[],
 *   parameters: ApiParameter[],
 *   returns: string | null,
 * }} ApiEntry
 */

const collapse = (/** @type {string} */ text) => text.replace(/\s+/gu, ' ').trim()
const withoutUndefined = (/** @type {string} */ text) => text.replace(/ \| undefined$/u, '')

/**
 * The export list of the entry module in declaration order: `export { A, B } from './x'`.
 * The checker resolves each name; this gives its source module and the order authors chose.
 *
 * @param {string} source
 * @returns {{ name: string, kind: 'runtime' | 'type', source: string }[]}
 */
export function parseEntryExports(source) {
  /** @type {{ name: string, kind: 'runtime' | 'type', source: string }[]} */
  const entries = []
  for (const match of source.matchAll(/export\s+(type\s+)?\{([\s\S]*?)\}\s+from\s+['"]([^'"]+)['"]/gu)) {
    const module = /** @type {string} */ (match[3])
      .replace(/^\.\//u, '')
      .replace(/\/index\.tsx?$/u, '')
      .replace(/\.(?:tsx?|js)$/u, '')
    for (const token of /** @type {string} */ (match[2]).split(',')) {
      const clean = token.replace(/\/\*[\s\S]*?\*\//gu, '').trim()
      if (!clean) continue
      const name = /** @type {string} */ (clean.split(/\s+as\s+/u).at(-1))
      entries.push({ name, kind: match[1] ? 'type' : 'runtime', source: module })
    }
  }
  return entries
}

/**
 * Defaults a component applies in its own body: `props.size ?? 'default'` and a
 * destructured `{ size = 'default' }`. JSDoc `@default` wins where both exist.
 *
 * @param {string} body
 * @returns {Map<string, string>}
 */
export function inferDefaults(body) {
  /** @type {Map<string, string>} */
  const defaults = new Map()
  const literal = String.raw`('[^'\n]*'|"[^"\n]*"|-?\d+(?:\.\d+)?|true|false)`
  for (const match of body.matchAll(new RegExp(String.raw`\bprops\.(\w+)\s*\?\?\s*${literal}`, 'gu')))
    if (!defaults.has(/** @type {string} */ (match[1])))
      defaults.set(/** @type {string} */ (match[1]), /** @type {string} */ (match[2]))
  return defaults
}

/**
 * Opens the design-system TypeScript project once; the API reference and the example
 * sources both read from it.
 *
 * @template Result
 * @param {(project: import('typescript/unstable/sync').Project) => Result} read
 * @returns {Result}
 */
export function withDesignSystemProject(read) {
  const api = new API({ cwd: repositoryRoot })
  try {
    const config = join(repositoryRoot, 'tsconfig.design-system.json')
    const snapshot = api.updateSnapshot({ openProjects: [config] })
    const project = snapshot.getProject(config) ?? snapshot.getProjects()[0]
    if (!project) throw new Error('The design-system project did not open.')
    return read(project)
  } finally {
    api.close()
  }
}

/**
 * @param {import('typescript/unstable/sync').Project} project
 * @returns {{ entries: ApiEntry[], version: string }}
 */
export function collectApi(project) {
  const version = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')).version
  const listed = parseEntryExports(readFileSync(entryFile, 'utf8'))
  {
    const { program, checker } = project
    const file = program.getSourceFile(entryFile)
    if (!file) throw new Error(`${entryFile} is not part of the design-system project.`)
    const moduleSymbol = checker.getSymbolAtLocation(file)
    if (!moduleSymbol) throw new Error('The entry module has no symbol.')
    const exported = new Map(checker.getExportsOfModule(moduleSymbol).map((symbol) => [symbol.name, symbol]))

    /** @param {import('typescript/unstable/sync').Symbol} symbol */
    const tag = (symbol, /** @type {string} */ name) => {
      const found = checker.getJsDocTagsOfSymbol(symbol).find((candidate) => candidate.name === name)
      return found ? collapse(found.text ?? '') || 'Deprecated.' : null
    }
    /** @param {import('typescript/unstable/sync').Symbol} symbol */
    const declarationOf = (symbol) => (symbol.valueDeclaration ?? symbol.declarations[0])?.resolve()

    /**
     * @param {import('typescript/unstable/sync').Type} type
     * @param {Map<string, string>} defaults
     * @returns {ApiMember[]}
     */
    const membersOf = (type, defaults = new Map()) =>
      checker.getPropertiesOfType(type).map((property) => {
        const declaration = /** @type {any} */ (declarationOf(property))
        const written =
          // A prop shared by union branches can have a different type in each branch.
          property.declarations.length === 1 &&
          declaration?.kind === SyntaxKind.PropertySignature &&
          declaration.type
            ? collapse(declaration.type.getText())
            : withoutUndefined(
                checker.typeToString(checker.getTypeOfSymbol(property) ?? checker.getAnyType()),
              )
        const documented = tag(property, 'default')
        return {
          name: property.name,
          required: !(property.flags & SymbolFlags.Optional),
          type: written,
          description: collapse(checker.getDocumentationCommentOfSymbol(property)),
          defaultValue: documented ?? defaults.get(property.name) ?? null,
          deprecated: tag(property, 'deprecated'),
        }
      })

    /** @type {ApiEntry[]} */
    const entries = []
    for (const item of listed) {
      const found = exported.get(item.name)
      if (!found) throw new Error(`${item.name} is listed in index.ts but the checker does not export it.`)
      const symbol = found.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(found) : found
      const declaration = /** @type {any} */ (declarationOf(symbol))
      /** @type {ApiEntry} */
      const entry = {
        name: item.name,
        kind: 'type',
        source: item.source,
        description: collapse(checker.getDocumentationCommentOfSymbol(symbol)),
        deprecated: tag(symbol, 'deprecated'),
        signature: '',
        propsType: null,
        members: [],
        parameters: [],
        returns: null,
      }
      if (item.kind === 'type') {
        const declared = checker.getDeclaredTypeOfSymbol(symbol)
        entry.signature = declaration ? declaration.getText().replace(/^export\s+/u, '') : item.name
        // A union lists only what its branches share, so only single object shapes get a table.
        const shape = declaration?.type?.kind
        const tabular =
          declaration?.kind === SyntaxKind.InterfaceDeclaration ||
          shape === SyntaxKind.TypeLiteral ||
          shape === SyntaxKind.IntersectionType ||
          shape === SyntaxKind.TypeReference
        if (tabular && !checker.getSignaturesOfType(declared, SignatureKind.Call).length)
          entry.members = membersOf(declared)
      } else {
        const type = checker.getTypeOfSymbol(symbol)
        if (!type) throw new Error(`${item.name} has no type.`)
        const [signature] = checker.getSignaturesOfType(type, SignatureKind.Call)
        entry.signature = checker.typeToString(type)
        if (signature) {
          const parameters = signature.getParameters()
          const returned = checker.getReturnTypeOfSignature(signature)
          entry.returns = returned ? checker.typeToString(returned) : null
          const signatureNode = /** @type {any} */ (signature.declaration?.resolve())
          /** @type {any[]} */
          const written = signatureNode?.parameters ?? declaration?.initializer?.parameters ?? []
          entry.parameters = parameters.map((parameter, index) => {
            const node = written[index]
            const parameterType = checker.getParameterType(signature, index)
            return {
              name: parameter.name,
              optional: Boolean(node?.questionToken || node?.initializer),
              type: node?.type
                ? collapse(node.type.getText())
                : parameterType
                  ? checker.typeToString(parameterType)
                  : 'unknown',
            }
          })
          const first = checker.getParameterType(signature, 0)
          if (/^[A-Z]/u.test(item.name) && parameters.length <= 1) {
            entry.kind = 'component'
            if (first) {
              entry.propsType = entry.parameters[0]?.type ?? null
              entry.members = membersOf(first, inferDefaults(declaration?.getText() ?? ''))
            }
          } else entry.kind = 'function'
        } else {
          entry.kind = 'constant'
          const initializer = declaration?.initializer?.getText()
          if (initializer && initializer.length <= 400) entry.signature = collapse(initializer)
        }
      }
      entries.push(entry)
    }
    return { entries, version }
  }
}
