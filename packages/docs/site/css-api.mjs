import { generate } from '../../faifo-design/src/api/index.ts'
import { responsiveQueries, tokenScales, utilities } from '../../faifo-design/src/api/utilities.ts'
import { cssApiCorpus } from './css-api-corpus.mjs'
import { examplePlatforms, readExample } from './examples.mjs'

/** @param {string} value */
const code = (value) => `\`${value}\``

export function cssApiCoverage() {
  const rows = Object.entries(cssApiCorpus).map(([group, entries]) => {
    const supported = entries.filter(({ className }) => generate(className) !== null).length
    const coverage = supported === entries.length ? 'Supported' : supported ? 'Partial' : 'Unavailable'
    return `| ${group} | ${coverage} | ${supported} of ${entries.length} |`
  })
  return ['| Group | Coverage | Classes generated |', '| --- | --- | ---: |', ...rows].join('\n')
}

export function cssApiReference() {
  const utilityRows = Object.entries(utilities).flatMap(([prefix, rows]) =>
    rows.map(
      ({
        property,
        key,
        scales,
        keywords,
        negative,
        arbitrary,
        arbitraryHint,
        values,
        integer,
        ratio,
        fractions,
        modifier,
      }) => {
        const named = [
          ...(key === undefined ? [] : [code(prefix)]),
          ...[...(keywords ?? []), ...Object.keys(values ?? {})].map((keyword) =>
            code(`${prefix}-${keyword}`),
          ),
          ...(integer ? [code(`${prefix}-<integer>`)] : []),
          ...(ratio ? [code(`${prefix}-<width>/<height>`)] : []),
          ...(scales ?? []).map((scale) => code(`${prefix}-<${scale}>`)),
        ]
        const arbitraryValue = arbitrary === false ? '—' : code(`${prefix}-[${arbitraryHint ?? 'value'}]`)
        const slash = fractions ? 'fraction' : modifier
        return `| ${code(property)} | ${named.join(', ') || '—'} | ${arbitraryValue} | ${negative ? 'Yes' : '—'} | ${slash ? code(slash) : '—'} |`
      },
    ),
  )
  const scaleRows = Object.entries(tokenScales).map(
    ([scale, values]) => `| ${code(scale)} | ${Object.keys(values).map(code).join(', ')} |`,
  )
  const responsiveRows = Object.entries(responsiveQueries).map(
    ([variant, query]) => `| ${code(`${variant}:`)} | ${code(query)} |`,
  )
  return [
    '| CSS property | Named classes and scale patterns | Arbitrary form | Negative | Slash syntax |',
    '| --- | --- | --- | --- | --- |',
    ...utilityRows,
    '',
    '### Token scales',
    '',
    'Replace the scale placeholder with one of its keys. For example, `p-<space>` becomes `p-4`.',
    '',
    '| Scale | Keys |',
    '| --- | --- |',
    ...scaleRows,
    '',
    '### Responsive variants',
    '',
    '| Prefix | Media query |',
    '| --- | --- |',
    ...responsiveRows,
  ].join('\n')
}

export function cssApiExamples() {
  return examplePlatforms.map(({ id, title }) => {
    const example = readExample(id, 'css-api')
    if (!example) throw new Error(`Missing CSS API example for ${id}`)
    return { id, title, example }
  })
}

/** @param {string} platform */
export function cssApiPreview(platform) {
  const match = cssApiExamples().find(({ id }) => id === platform)
  if (!match) throw new Error(`Unknown CSS API example platform: ${platform}`)
  const { id, title, example } = match
  return [
    `<div class="demo"><div class="demo-head"><a href="${example.frame}">Open the ${title} card</a></div><iframe class="example-frame" title="CSS API card in ${title}" loading="lazy" src="${example.frame}"></iframe></div>`,
    ...example.files.map(
      (file, index) =>
        `<details class="demo-code"><summary>View ${file.name}</summary><div id="css-api-source-${id}-${index}">${file.html}</div></details>`,
    ),
  ].join('\n\n')
}
