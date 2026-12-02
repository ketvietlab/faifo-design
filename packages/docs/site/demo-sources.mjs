// Reads the source of every catalogue specimen, so an example shows the code that
// rendered it. The specimen is the single source: its `render` body is printed with
// the imports it needs and the local fixtures it reads. Nothing is retyped by hand.
import { join, posix } from 'node:path'
import { SyntaxKind } from 'typescript/unstable/ast'
import { packageRoot } from './api.mjs'

const specimenFile = join(packageRoot, 'src/catalogue/specimens.tsx')

/** @typedef {{ id: string, group: string, name: string, description: string, code: string }} DemoSource */

/** Removes the indentation every line of a block shares. */
export function dedent(/** @type {string} */ text) {
  const lines = text.replace(/\t/gu, '  ').split('\n')
  const indents = lines.filter((line) => line.trim()).map((line) => line.match(/^ */u)?.[0].length ?? 0)
  // The first line of a node's text starts at the node, not at its line's indentation.
  const shared = Math.min(...indents.slice(1), Number.POSITIVE_INFINITY)
  if (!Number.isFinite(shared)) return text.trim()
  return lines
    .map((line, index) => (index === 0 ? line.trimStart() : line.slice(Math.min(shared, line.length))))
    .join('\n')
    .trim()
}

/** @param {any} node @param {(node: any) => void} visit */
const walk = (node, visit) => {
  visit(node)
  node.forEachChild((/** @type {any} */ child) => walk(child, visit))
}

/**
 * Names a block reads: identifiers that are not the name half of a property, a JSX
 * attribute or a member access. Those are labels, not references.
 *
 * @param {any} root
 * @returns {Set<string>}
 */
const referencesIn = (root) => {
  /** @type {Set<string>} */
  const names = new Set()
  walk(root, (node) => {
    if (node.kind !== SyntaxKind.Identifier) return
    const parent = node.parent
    const label =
      parent &&
      parent.name === node &&
      (parent.kind === SyntaxKind.JsxAttribute ||
        parent.kind === SyntaxKind.PropertyAssignment ||
        parent.kind === SyntaxKind.PropertyAccessExpression ||
        parent.kind === SyntaxKind.PropertySignature ||
        parent.kind === SyntaxKind.MethodDeclaration)
    if (!label) names.add(node.getText())
  })
  return names
}

/** @param {any} node */
const stringValue = (node) => (node ? String(node.getText()).slice(1, -1) : '')

/**
 * @param {import('typescript/unstable/sync').Project} project
 * @param {ReadonlySet<string>} publicNames runtime and type exports of the package entry
 * @returns {Map<string, DemoSource>} keyed by `group/example`
 */
export function collectDemoSources(project, publicNames) {
  const file = /** @type {any} */ (project.program.getSourceFile(specimenFile))
  if (!file) throw new Error(`${specimenFile} is not part of the design-system project.`)

  /** Top-level declarations of the specimen module, by name. @type {Map<string, any>} */
  const locals = new Map()
  /** Imported names and the module each comes from. @type {Map<string, string>} */
  const imports = new Map()
  for (const statement of file.statements) {
    if (statement.kind === SyntaxKind.ImportDeclaration) {
      const module = stringValue(statement.moduleSpecifier)
      // The renderer bridge uses ketjs-view names in specimens. Published examples import them directly.
      const from = module === '../renderer.ts' ? '@ketvietlab/ketjs-view' : module
      for (const element of statement.importClause?.namedBindings?.elements ?? [])
        imports.set(element.name.getText(), from)
    } else if (statement.kind === SyntaxKind.VariableStatement) {
      for (const declaration of statement.declarationList.declarations)
        if (declaration.name.kind === SyntaxKind.Identifier) locals.set(declaration.name.getText(), statement)
    } else if (
      statement.kind === SyntaxKind.FunctionDeclaration ||
      statement.kind === SyntaxKind.TypeAliasDeclaration
    ) {
      if (statement.name) locals.set(statement.name.getText(), statement)
    }
  }

  /** @param {any} object @param {string} name */
  const property = (object, name) =>
    object.properties.find(
      (/** @type {any} */ candidate) =>
        candidate.kind === SyntaxKind.PropertyAssignment && candidate.name.getText() === name,
    )?.initializer

  /** @type {Map<string, DemoSource>} */
  const sources = new Map()
  walk(file, (node) => {
    if (node.kind !== SyntaxKind.ObjectLiteralExpression) return
    const examples = property(node, 'examples')
    const group = property(node, 'id')
    if (!examples || !group || examples.kind !== SyntaxKind.ArrayLiteralExpression) return
    for (const example of examples.elements) {
      if (example.kind !== SyntaxKind.ObjectLiteralExpression) continue
      const render = property(example, 'render')
      const id = property(example, 'id')
      if (!render || !id) continue
      let body = render.body ?? render
      while (body.kind === SyntaxKind.ParenthesizedExpression) body = body.expression

      // Fixtures the body reads, and the fixtures those read, in declaration order.
      /** @type {Set<any>} */
      const fixtures = new Set()
      const names = referencesIn(body)
      const pending = [...names]
      while (pending.length) {
        const statement = locals.get(/** @type {string} */ (pending.pop()))
        if (!statement || fixtures.has(statement)) continue
        fixtures.add(statement)
        for (const name of referencesIn(statement))
          if (!names.has(name)) {
            names.add(name)
            pending.push(name)
          }
      }

      const fromPackage = [...names].filter((name) => publicNames.has(name) && imports.has(name)).sort()
      const fromView = [...names].filter((name) => imports.get(name) === '@ketvietlab/ketjs-view').sort()
      const fromCatalogue = [...names]
        .filter(
          (name) =>
            imports.has(name) && !publicNames.has(name) && imports.get(name) !== '@ketvietlab/ketjs-view',
        )
        .sort()
      const lines = []
      if (fromView.length) lines.push(`import { ${fromView.join(', ')} } from '@ketvietlab/ketjs-view'`)
      if (fromPackage.length) lines.push(`import { ${fromPackage.join(', ')} } from 'faifo-design'`)
      for (const name of fromCatalogue)
        lines.push(
          `// ${name}: a catalogue fixture, ${posix.normalize(`packages/faifo-design/src/catalogue/${imports.get(name)}`)}`,
        )
      const declared = file.statements.filter((/** @type {any} */ statement) => fixtures.has(statement))
      // Top-level statements start at the margin, so their text is already flush.
      const blocks = [
        lines.join('\n'),
        ...declared.map((/** @type {any} */ statement) => statement.getText().trim()),
      ]
      const expression = dedent(body.getText())
      blocks.push(
        body.kind === SyntaxKind.Block
          ? `export const Example = () => ${expression}`
          : `export const Example = () => (\n${expression
              .split('\n')
              .map((line) => (line ? `  ${line}` : line))
              .join('\n')}\n)`,
      )
      const key = `${stringValue(group)}/${stringValue(id)}`
      sources.set(key, {
        id: stringValue(id),
        group: stringValue(group),
        name: stringValue(property(example, 'name')),
        description: stringValue(property(example, 'description')),
        code: `${blocks.filter(Boolean).join('\n\n')}\n`,
      })
    }
  })
  return sources
}
