import { describe, expect, it } from 'vitest'

import {
  FALLBACK_PALETTES,
  hashString,
  spaceFallbackArt,
  spaceInitials,
} from './fallback-art'

const ids: string[] = Array.from(
  { length: 50 },
  (_, i) => `50000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
)

const FIRST_ID = '50000000-0000-4000-8000-000000000001'
const SECOND_ID = '50000000-0000-4000-8000-000000000002'

describe('spaceFallbackArt (STORY-17)', () => {
  it('gives one Space the same artwork every time', () => {
    const space = { id: FIRST_ID, name: 'Kapihan Study Hall' }
    expect(spaceFallbackArt(space, ['noise_quiet'])).toEqual(
      spaceFallbackArt(space, ['noise_quiet']),
    )
  })

  it('spreads 50 Spaces across every palette and many layouts', () => {
    const arts = ids.map((id) => spaceFallbackArt({ id, name: 'Same Name' }))
    const palettes = new Set(arts.map((art) => art.palette.id))
    expect(palettes.size).toBe(FALLBACK_PALETTES.length)

    const layouts = new Set(
      arts.map(
        (art) => `${art.palette.id}:${art.angle}:${art.blobs[0].x}:${art.blobs[0].y}`,
      ),
    )
    expect(layouts.size).toBe(50)
  })

  it('keeps every blob inside a sensible frame', () => {
    for (const id of ids) {
      for (const blob of spaceFallbackArt({ id, name: 'X' }).blobs) {
        expect(blob.x).toBeGreaterThanOrEqual(-10)
        expect(blob.x).toBeLessThanOrEqual(110)
        expect(blob.y).toBeGreaterThanOrEqual(-10)
        expect(blob.y).toBeLessThanOrEqual(110)
        expect(blob.size).toBeGreaterThan(0)
      }
    }
  })

  it('reads the noise tags for its pattern', () => {
    expect(spaceFallbackArt({ id: SECOND_ID, name: 'A' }, ['noise_silent']).pattern).toBe(
      'dots',
    )
    expect(
      spaceFallbackArt({ id: SECOND_ID, name: 'A' }, ['noise_moderate']).pattern,
    ).toBe('rows')
  })
})

describe('spaceInitials', () => {
  it.each([
    ['Workplace Cafe - Banawa', 'WC'],
    ['The Study Nook', 'SN'],
    ['Kapihan', 'K'],
    ['sync hub', 'SH'],
    ['  ', '·'],
  ])('%s → %s', (name, initials) => {
    expect(spaceInitials(name)).toBe(initials)
  })
})

describe('hashString', () => {
  it('is stable and unsigned', () => {
    expect(hashString('abc')).toBe(hashString('abc'))
    expect(hashString('abc')).not.toBe(hashString('abd'))
    expect(hashString('abc')).toBeGreaterThanOrEqual(0)
  })
})
