/**
 * The artwork a Space shows while it has no photographs (STORY-17): a gradient in one of the Worq
 * palettes, three soft colour blobs, one faint pattern and the Space's initials. Everything comes
 * from the Space's own id, name and tags, so two Spaces rarely look alike and one Space looks the
 * same on its card and on its profile, on every visit and on the server as in the browser.
 *
 * Pure: no database, no session, no React.
 */

export interface FallbackPalette {
  id: string
  /** The ground, dark enough for white text on the profile's first screen. */
  base: string
  /** The three blobs, from the biggest to the accent. */
  blobs: readonly [string, string, string]
}

export const FALLBACK_PALETTES: readonly FallbackPalette[] = [
  { id: 'forest', base: '#0f2a1e', blobs: ['#2f7a55', '#1d4a36', '#8fae5c'] },
  { id: 'sage', base: '#18291f', blobs: ['#5f8a72', '#33584a', '#b7c48e'] },
  { id: 'moss', base: '#1c2612', blobs: ['#5d7a2e', '#3b5220', '#c2b25a'] },
  { id: 'teal', base: '#0d2627', blobs: ['#2c7068', '#1b4b47', '#7fb3a4'] },
  { id: 'olive', base: '#24240f', blobs: ['#7a7436', '#4f4b22', '#c9b46a'] },
  { id: 'clay', base: '#2a1b13', blobs: ['#9a5f3c', '#5f3a24', '#d2a46e'] },
  { id: 'dusk', base: '#141f24', blobs: ['#3f6b72', '#24434a', '#c49a5a'] },
]

export type FallbackPattern = 'dots' | 'rows' | 'arcs'

export interface FallbackBlob {
  /** Centre, as a percentage of the frame's width and height. */
  x: number
  y: number
  /** Diameter, as a percentage of the frame's longer side. */
  size: number
  color: string
}

export interface SpaceFallbackArt {
  palette: FallbackPalette
  /** The gradient's direction, in degrees. */
  angle: number
  blobs: readonly [FallbackBlob, FallbackBlob, FallbackBlob]
  pattern: FallbackPattern
  /** One or two letters from the Space's name. */
  initials: string
}

/** FNV-1a, 32-bit: a small, stable string hash. */
export function hashString(value: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** mulberry32: a seeded generator, so one seed always deals the same numbers. */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SMALL_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'de', 'for', 'of', 'the', '&'])

/**
 * The Space's initials: the first letters of its first two words, skipping small words and
 * separators ("Workplace Cafe - Banawa" → "WC", "The Study Nook" → "SN", "Kapihan" → "K").
 */
export function spaceInitials(name: string): string {
  const words = name
    .split(/[\s\-–—·|/,]+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((word) => word.length > 0)
  const significant = words.filter((word) => !SMALL_WORDS.has(word.toLowerCase()))
  const picked = (significant.length > 0 ? significant : words).slice(0, 2)
  return picked.map((word) => word.charAt(0).toUpperCase()).join('') || '·'
}

/**
 * A silent or quiet Space gets the even dot grid, a collaborative one the seat rows; any other
 * Space takes one of the three from its id.
 */
function pickPattern(tagIds: readonly string[], random: () => number): FallbackPattern {
  if (tagIds.includes('noise_silent') || tagIds.includes('noise_quiet')) return 'dots'
  if (tagIds.includes('noise_moderate')) return 'rows'
  const patterns = ['dots', 'rows', 'arcs'] as const
  return patterns[Math.floor(random() * patterns.length)] ?? 'dots'
}

const round = (value: number) => Math.round(value * 10) / 10

/** The artwork for one Space, from its id, its name and its curated tag ids. */
export function spaceFallbackArt(
  space: { id: string; name: string },
  tagIds: readonly string[] = [],
): SpaceFallbackArt {
  const random = seededRandom(hashString(space.id))
  const palette =
    FALLBACK_PALETTES[Math.floor(random() * FALLBACK_PALETTES.length)] ??
    FALLBACK_PALETTES[0]!
  const angle = Math.floor(random() * 360)

  // The big blob sits near one corner, the second across from it, the accent somewhere between,
  // so every layout keeps some dark ground and some light.
  const corner = Math.floor(random() * 4)
  const cx = corner % 2 === 0 ? 10 + random() * 25 : 65 + random() * 25
  const cy = corner < 2 ? 5 + random() * 30 : 65 + random() * 30
  const blobs: SpaceFallbackArt['blobs'] = [
    {
      x: round(cx),
      y: round(cy),
      size: round(70 + random() * 30),
      color: palette.blobs[0],
    },
    {
      x: round(100 - cx + (random() - 0.5) * 20),
      y: round(100 - cy + (random() - 0.5) * 20),
      size: round(55 + random() * 25),
      color: palette.blobs[1],
    },
    {
      x: round(30 + random() * 40),
      y: round(25 + random() * 50),
      size: round(28 + random() * 22),
      color: palette.blobs[2],
    },
  ]

  return {
    palette,
    angle,
    blobs,
    pattern: pickPattern(tagIds, random),
    initials: spaceInitials(space.name),
  }
}
