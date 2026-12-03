import { extractSources } from './source.ts'

/** Generate CSS from HTML class attributes and complete utility tokens in source literals. */
export function extractCss(htmlOrSource: string): string {
  return extractSources([htmlOrSource])
}
