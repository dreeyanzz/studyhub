import { describe, expect, it } from 'vitest'

import {
  formatSearchableDates,
  getHighlightSegments,
  matchesSmartQuery,
  scoreSmartMatch,
} from './smart-match'

describe('lib/search/smart-match (STORY-17)', () => {
  it('ranks title prefix and word-prefix matches ahead of secondary address/tag matches', () => {
    const exactHub = scoreSmartMatch('hub', ['Hub Cebu', 'Lahug, Cebu City'])
    const wordHub = scoreSmartMatch('hub', ['Kapihan Study Hub', 'IT Park, Cebu City'])
    const descHub = scoreSmartMatch('hub', [
      'Sulok Co-working',
      'Banilad, Cebu City',
      'A cozy study hub near schools',
    ])

    expect(exactHub).toBeGreaterThan(wordHub)
    expect(wordHub).toBeGreaterThan(descHub)
    expect(descHub).toBeGreaterThan(0)
  })

  it('matches incremental partial letters, hyphens, punctuation, and multi-token queries', () => {
    const fields = [
      'Espacio-Presso Study Hub',
      'Cebu IT Park, Lahug',
      'Wi-Fi: Fast (50+ Mbps)',
      'Open 24 hours',
    ]

    expect(matchesSmartQuery('e', fields)).toBe(true)
    expect(matchesSmartQuery('esp', fields)).toBe(true)
    expect(matchesSmartQuery('espacio presso', fields)).toBe(true)
    expect(matchesSmartQuery('it park wifi', fields)).toBe(true)
    expect(matchesSmartQuery('lahug 24', fields)).toBe(true)
    expect(matchesSmartQuery('nonexistent-place', fields)).toBe(false)
  })

  it('formats Manila searchable date strings for month queries', () => {
    const formatted = formatSearchableDates('2026-11-28T10:00:00Z')
    expect(formatted).toContain('November')
    expect(formatted).toContain('Nov')
    expect(formatted).toContain('2026')
  })

  it('splits highlight segments safely for direct and multi-token queries', () => {
    expect(getHighlightSegments('Kapihan Study Hub', 'hub')).toEqual([
      { text: 'Kapihan Study ', match: false },
      { text: 'Hub', match: true },
    ])

    expect(getHighlightSegments('Kapihan Study Hub', 'it park study')).toEqual([
      { text: 'Kapihan ', match: false },
      { text: 'Study', match: true },
      { text: ' Hub', match: false },
    ])

    expect(getHighlightSegments('Kapihan Study Hub', '')).toEqual([
      { text: 'Kapihan Study Hub', match: false },
    ])
  })

  it('needs every word of a multi-word query unless brandPrefix is set', () => {
    const fields = [
      'Kapihan Study Hall',
      '12 Invented Street, Lahug',
      'Open 7:00 AM - 10:00 PM',
    ]

    expect(scoreSmartMatch('kapihan zzzz', fields)).toBe(0)
    expect(scoreSmartMatch('kapihan 24h', fields)).toBe(0)
    expect(scoreSmartMatch('kapihan lahug', fields)).toBeGreaterThan(0)
    // The Administrator queues keep the compound brand-prefix match (#470).
    expect(matchesSmartQuery('Espacio-Presso', ['Espacio', 'Cebu City'])).toBe(false)
    expect(
      matchesSmartQuery('Espacio-Presso', ['Espacio', 'Cebu City'], {
        brandPrefix: true,
      }),
    ).toBe(true)
  })

  it('matches letters in order only when fuzzy is set', () => {
    expect(scoreSmartMatch('kph', ['Kapihan'])).toBe(0)
    expect(scoreSmartMatch('kph', ['Kapihan'], { fuzzy: true })).toBeGreaterThan(0)
    expect(matchesSmartQuery('ana', ['Arena Hub', 'Lahug'])).toBe(false)
  })
})
