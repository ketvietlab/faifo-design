export type SearchItem = {
  title: string
  description: string
  route: string
  section: string
  keywords: string
}

/** Title matches lead, then names a page documents, then its description. */
export function searchItems(items: readonly SearchItem[], query: string, limit = 8): SearchItem[] {
  const terms = query.toLowerCase().split(/\s+/u).filter(Boolean)
  if (!terms.length) return []
  const scored: { item: SearchItem; score: number }[] = []
  for (const item of items) {
    const title = item.title.toLowerCase()
    const keywords = item.keywords.toLowerCase().split(/\s+/u)
    const description = item.description.toLowerCase()
    let score = 0
    for (const term of terms) {
      let best = 0
      if (title === term) best = 100
      else if (title.startsWith(term)) best = 60
      else if (title.includes(term)) best = 40
      if (keywords.includes(term)) best = Math.max(best, 80)
      else if (keywords.some((keyword) => keyword.startsWith(term))) best = Math.max(best, 50)
      else if (keywords.some((keyword) => keyword.includes(term))) best = Math.max(best, 25)
      if (description.includes(term)) best = Math.max(best, 10)
      if (!best) {
        score = 0
        break
      }
      score += best
    }
    if (score) scored.push({ item, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, limit)
    .map(({ item }) => item)
}
