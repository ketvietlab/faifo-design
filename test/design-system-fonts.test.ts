import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { brotliDecompressSync } from 'node:zlib'
import { buildDesignSystemStyles } from '../tools/build-design-system-styles.mjs'

const FONTS = 'packages/faifo-design/src/foundations/fonts'
const FACES = [
  { file: 'PortoFaifoSans[opsz,wght].woff2', family: 'Porto Faifo Sans', weight: '300 900', style: 'normal' },
  { file: 'PortoFaifoMono-Regular.woff2', family: 'Porto Faifo Mono', weight: '400', style: 'normal' },
  { file: 'PortoFaifoMono-Medium.woff2', family: 'Porto Faifo Mono', weight: '500', style: 'normal' },
  { file: 'InterVariable.woff2', family: 'Inter', weight: '100 900', style: 'normal' },
  { file: 'InterVariable-Italic.woff2', family: 'Inter', weight: '100 900', style: 'italic' },
]

test('public stylesheet embeds the Porto Faifo and Inter faces when served at a relocated CSS URL', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'faifo-font-styles-'))
  try {
    const output = join(dir, 'content-hash', 'styles.css')
    await buildDesignSystemStyles(output)
    const css = await readFile(output, 'utf8')
    // The stand-ins for the swap period draw with platform fonts and embed nothing.
    const faces = (css.match(/@font-face\{[^}]+\}/gu) ?? []).filter((face) => !face.includes(' Fallback'))
    assert.equal(faces.length, FACES.length)
    for (const [index, { file, family, weight, style }] of FACES.entries()) {
      const face: string = faces[index]
      assert.ok(
        face.replaceAll('"', '').includes(`font-family:${family};`),
        `${file} is registered as ${family}`,
      )
      assert.match(face, new RegExp(`font-weight:${weight};`, 'u'))
      assert.match(face, /font-display:swap;/u)
      assert.match(face, new RegExp(`font-style:${style};`, 'u'))
      assert.doesNotMatch(face, /local\(/u)
      const embedded: RegExpMatchArray | null = face.match(/url\(data:font\/woff2;base64,([A-Za-z\d+/=]+)\)/u)
      assert.ok(embedded, 'font must not resolve relative to the runtime stylesheet URL')
      const source = await readFile(`${FONTS}/${file}`)
      assert.equal(source.subarray(0, 4).toString(), 'wOF2')
      assert.deepEqual(Buffer.from(embedded[1], 'base64'), source)
    }
    assert.match(css, /--faifo-font-sans:\s*"Porto Faifo Sans", "Porto Faifo Sans Fallback", "Inter", /u)
    assert.match(css, /--faifo-font-display: var\(--faifo-font-sans\)/u)
    assert.match(css, /--faifo-font-mono:\s*"Porto Faifo Mono", "Porto Faifo Mono Fallback", /u)
    assert.match(css, /font-optical-sizing:auto/u)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

// KÉT Sans may not be redistributed, so the public package must not carry it in any form.
test('design system ships Porto Faifo and Inter under OFL-1.1', async () => {
  assert.deepEqual((await readdir(FONTS)).sort(), [
    'InterVariable-Italic.woff2',
    'InterVariable.woff2',
    'LICENSE.txt',
    'PortoFaifo-OFL.txt',
    'PortoFaifoMono-Medium.woff2',
    'PortoFaifoMono-Regular.woff2',
    'PortoFaifoSans[opsz,wght].woff2',
    'README.md',
  ])
  const tokens = await readFile('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  const families = [...tokens.matchAll(/@font-face\s*\{[^}]*font-family:\s*"([^"]+)"/gu)].map(
    (face) => face[1],
  )
  assert.deepEqual(
    [...new Set(families)],
    [
      'Porto Faifo Sans',
      'Porto Faifo Mono',
      'Inter',
      'Porto Faifo Sans Fallback',
      'Porto Faifo Mono Fallback',
    ],
  )
  const manifest = JSON.parse(await readFile('packages/faifo-design/package.json', 'utf8'))
  assert.equal(manifest.license, 'MIT AND ISC AND OFL-1.1')
  const notice = await readFile('packages/faifo-design/LICENSE', 'utf8')
  assert.match(notice, /SIL Open Font License, Version 1\.1/u)
  assert.match(notice, /The Porto Faifo Project Authors/u)
  assert.doesNotMatch(notice, /KÉT Sans/u)
})

/** The vertical metrics of a WOFF2 file: `head.unitsPerEm` and the `hhea` ascender and descender. */
const verticalMetrics = async (file: string) => {
  const font = await readFile(`${FONTS}/${file}`)
  assert.equal(font.subarray(0, 4).toString(), 'wOF2')
  const tableCount = font.readUInt16BE(12)
  const compressedSize = font.readUInt32BE(20)
  // Known-tag indexes of the WOFF2 table directory that matter here.
  const HEAD = 1
  const HHEA = 2
  const GLYF = 10
  const LOCA = 11
  let cursor = 48
  const base128 = () => {
    let value = 0
    for (;;) {
      const byte = font[cursor++] as number
      value = value * 128 + (byte & 0x7f)
      if (!(byte & 0x80)) return value
    }
  }
  const offsets = new Map<number, number>()
  let offset = 0
  for (let index = 0; index < tableCount; index++) {
    const flags = font[cursor++] as number
    const tag = flags & 0x3f
    if (tag === 0x3f) cursor += 4
    const length = base128()
    // glyf and loca are transformed at version 0; every other table at a non-zero version.
    const transformed = tag === GLYF || tag === LOCA ? flags >> 6 === 0 : flags >> 6 !== 0
    offsets.set(tag, offset)
    offset += transformed ? base128() : length
  }
  const tables = brotliDecompressSync(font.subarray(cursor, cursor + compressedSize))
  const head = offsets.get(HEAD) as number
  const hhea = offsets.get(HHEA) as number
  return {
    unitsPerEm: tables.readUInt16BE(head + 18),
    ascent: tables.readInt16BE(hhea + 4),
    descent: -tables.readInt16BE(hhea + 6),
  }
}

// A brand face arrives after the first paint (`font-display: swap`). Until then text is drawn
// with the next family, and a family with other advances re-breaks every line on arrival.
test('each brand family is followed by a stand-in with its metrics, drawn by a platform font', async () => {
  const tokens = await readFile('packages/faifo-design/src/foundations/tokens.css', 'utf8')
  const faces = [...tokens.matchAll(/@font-face\s*\{([^}]*)\}/gu)].map((face) => face[1] as string)
  const descriptor = (face: string, name: string) =>
    face.match(new RegExp(`(?:^|;|\\s)${name}:\\s*([^;]+);`, 'u'))?.[1]?.trim() ?? ''
  const percent = (face: string, name: string) => {
    const value = descriptor(face, name)
    assert.match(value, /^\d+(?:\.\d+)?%$/u, `${name} is a percentage`)
    return Number.parseFloat(value) / 100
  }
  const standIns = (family: string) =>
    faces.filter((face) => descriptor(face, 'font-family') === `"${family}"`)

  for (const { brand, file, weights } of [
    { brand: 'Porto Faifo Sans', file: 'PortoFaifoSans[opsz,wght].woff2', weights: [400, 500, 600, 700] },
    { brand: 'Porto Faifo Mono', file: 'PortoFaifoMono-Regular.woff2', weights: [400, 500] },
  ]) {
    const fallback = `${brand} Fallback`
    // Directly after the brand family: a web font further down the stack would be fetched
    // for the swap period and swap in with metrics of its own.
    assert.match(tokens, new RegExp(`"${brand}", "${fallback}", `, 'u'))
    const candidates = standIns(fallback)
    assert.ok(candidates.length > 0, `${fallback} is declared`)
    const metrics = await verticalMetrics(file)
    const coverage = descriptor(candidates[0] as string, 'unicode-range')
    for (const face of candidates) {
      const sources = descriptor(face, 'src')
      assert.match(sources, /^local\("[^"]+"\)(?:,\s*local\("[^"]+"\))*$/u, 'a stand-in downloads nothing')
      // Overrides are scaled by size-adjust with the glyphs, so their product is the brand metric.
      const adjust = percent(face, 'size-adjust')
      assert.ok(
        Math.abs(percent(face, 'ascent-override') * adjust - metrics.ascent / metrics.unitsPerEm) < 0.0002,
        `${fallback} keeps the ascent of ${file}`,
      )
      assert.ok(
        Math.abs(percent(face, 'descent-override') * adjust - metrics.descent / metrics.unitsPerEm) < 0.0002,
        `${fallback} keeps the descent of ${file}`,
      )
      assert.equal(percent(face, 'line-gap-override'), 0)
      assert.equal(descriptor(face, 'font-display'), '', 'a local font has no swap period of its own')
      // A character the brand face lacks must still reach the next family.
      assert.match(coverage, /^U\+20-7E, /u)
      assert.equal(descriptor(face, 'unicode-range'), coverage)
    }
    for (const weight of weights) {
      const answering = candidates.filter((face) => {
        const [from = 0, to = from] = descriptor(face, 'font-weight').split(' ').map(Number)
        return from <= weight && weight <= to
      })
      assert.equal(answering.length, 1, `exactly one ${fallback} face answers weight ${weight}`)
    }
  }
})
