/**
 * Shared Smart Search matching, relevance ranking, date indexing, and highlight
 * segmentation used across Host, Seeker, and Discovery portals (STORY-17).
 *
 * Pure module: no React, no DOM, no Supabase.
 */

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function compactSearchText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Formats ISO timestamps into searchable Asia/Manila month/date strings
 * (e.g. "December 9, 2026 Dec 9, 2026") so queries like "December" match dated items.
 */
export function formatSearchableDates(
  ...isos: ReadonlyArray<string | null | undefined>
): string {
  const parts: string[] = []
  for (const iso of isos) {
    if (!iso) continue
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) continue
    try {
      const full = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(date)
      const short = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date)
      parts.push(full, short)
    } catch {
      parts.push(iso)
    }
  }
  return parts.join(' ')
}

export interface SmartMatchOptions {
  /**
   * Let a multi-word query match on its first word alone when that word (4+ letters)
   * is in the title, e.g. "Espacio-Presso" finds "Espacio". Only the Administrator
   * queues use it (#470, #471, #472): elsewhere it would show "Kapihan 24h" for a
   * Kapihan that is not open 24 hours.
   */
  brandPrefix?: boolean
  /**
   * Accept the query's letters in order inside a short title ("kph" -> "Kapihan").
   * Loose enough to match "ana" to "Arena", so it is for suggestions only, never for
   * filtering a list.
   */
  fuzzy?: boolean
}

/**
 * Computes a positive relevance score when `query` matches `fields`, or `0` when it
 * does not match. Higher scores indicate closer title/prefix similarity so incremental
 * typing ("h" -> "hu" -> "hub") surfaces exact hubs first while still catching
 * multi-word, hyphen-agnostic, amenity, and area queries. Every word of a multi-word
 * query must match unless `options.brandPrefix` is set.
 */
export function scoreSmartMatch(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
  options: SmartMatchOptions = {},
): number {
  const rawQuery = query.trim().toLowerCase()
  if (!rawQuery) return 1

  const validFields = fields.filter((f): f is string => Boolean(f && f.trim()))
  if (validFields.length === 0) return 0

  const normQuery = normalizeSearchText(query)
  const compactQuery = compactSearchText(query)
  if (!normQuery) return 1

  const primaryRaw = validFields[0] ?? ''
  const primaryNorm = normalizeSearchText(primaryRaw)
  const primaryCompact = compactSearchText(primaryRaw)

  // Tier 1: Primary title exact or prefix match
  if (primaryNorm === normQuery || primaryCompact === compactQuery) return 120
  if (primaryNorm.startsWith(normQuery) || primaryCompact.startsWith(compactQuery)) {
    return 105
  }

  // Tier 2: Any word in primary title starts with the query (e.g. "hub" -> "Kapihan Study Hub")
  const primaryWords = primaryNorm.split(' ')
  if (primaryWords.some((word) => word.startsWith(normQuery))) {
    return 90
  }

  // Tier 3: Substring / hyphen-agnostic match inside primary title
  if (
    primaryRaw.toLowerCase().includes(rawQuery) ||
    primaryNorm.includes(normQuery) ||
    (compactQuery.length >= 2 && primaryCompact.includes(compactQuery))
  ) {
    return 78
  }

  // Tier 4: Direct match inside secondary fields (address, district, tags, hours, status)
  const secondaryFields = validFields.slice(1)
  const secondaryNorm = normalizeSearchText(secondaryFields.join(' '))
  const secondaryCompact = compactSearchText(secondaryFields.join(' '))
  const secondaryWords = secondaryNorm.split(' ')

  if (secondaryWords.some((word) => word.startsWith(normQuery))) {
    return 64
  }
  if (
    secondaryFields.some((f) => f.toLowerCase().includes(rawQuery)) ||
    secondaryNorm.includes(normQuery) ||
    (compactQuery.length >= 2 && secondaryCompact.includes(compactQuery))
  ) {
    return 54
  }

  // Tier 5: Multi-token match across all combined fields (e.g. "cebu wifi quiet" -> "Wi-Fi")
  const tokens = normQuery.split(' ').filter(Boolean)
  const combinedNorm = normalizeSearchText(validFields.join(' '))
  const combinedCompact = compactSearchText(validFields.join(' '))
  const combinedWords = combinedNorm.split(' ')
  if (tokens.length > 1) {
    const allTokensMatch = tokens.every(
      (token) =>
        combinedNorm.includes(token) ||
        combinedWords.some((word) => word.startsWith(token)) ||
        (token.length >= 2 && combinedCompact.includes(token)),
    )
    if (allTokensMatch) {
      const titleHitCount = tokens.filter(
        (t) => primaryNorm.includes(t) || primaryCompact.includes(t),
      ).length
      return 44 + Math.min(20, titleHitCount * 10)
    }

    // Compound brand-prefix fallback (e.g. "Espacio-Presso" matches "Espacio")
    const firstToken = tokens[0] ?? ''
    if (
      options.brandPrefix &&
      firstToken.length >= 4 &&
      primaryNorm.includes(firstToken)
    ) {
      return 30
    }
  }

  // Tier 6: Single-token fuzzy prefix/subsequence tolerance for 3+ char queries
  if (options.fuzzy && compactQuery.length >= 3) {
    let qi = 0
    for (let i = 0; i < primaryCompact.length && qi < compactQuery.length; i++) {
      if (primaryCompact[i] === compactQuery[qi]) qi++
    }
    if (qi === compactQuery.length && primaryCompact.length <= compactQuery.length * 3) {
      return 20
    }
  }

  return 0
}

/**
 * Boolean convenience wrapper over `scoreSmartMatch`. Empty queries match everything.
 */
export function matchesSmartQuery(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
  options: SmartMatchOptions = {},
): boolean {
  return scoreSmartMatch(query, fields, options) > 0
}

export interface HighlightSegment {
  text: string
  match: boolean
}

/**
 * Splits `text` into plain/highlighted segments for the strongest match of `query`.
 * Pure string slicing (no HTML injection).
 */
export function getHighlightSegments(text: string, query: string): HighlightSegment[] {
  const trimmed = query.trim()
  if (!trimmed || !text) return [{ text, match: false }]

  const lowerText = text.toLowerCase()
  const lowerQuery = trimmed.toLowerCase()

  let start = lowerText.indexOf(lowerQuery)
  let length = trimmed.length

  if (start === -1) {
    const tokens = normalizeSearchText(trimmed)
      .split(' ')
      .filter((t) => t.length >= 1)
      .sort((a, b) => b.length - a.length)

    for (const token of tokens) {
      const idx = lowerText.indexOf(token)
      if (idx !== -1) {
        start = idx
        length = token.length
        break
      }
    }
  }

  if (start === -1) return [{ text, match: false }]

  const segments: HighlightSegment[] = []
  if (start > 0) segments.push({ text: text.slice(0, start), match: false })
  segments.push({ text: text.slice(start, start + length), match: true })
  if (start + length < text.length) {
    segments.push({ text: text.slice(start + length), match: false })
  }
  return segments
}
