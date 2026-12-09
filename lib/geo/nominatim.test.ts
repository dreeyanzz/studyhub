import { describe, expect, it } from 'vitest'

import {
  findCebuDistrictFallback,
  formatNominatimAddress,
  nearestCebuDistrictLabel,
} from './nominatim'

describe('lib/geo/nominatim (H1 two-way Address <-> Map Pin helpers)', () => {
  it('resolves Metro Cebu districts from partial address strings', () => {
    const itPark = findCebuDistrictFallback('3F Skyrise 4, Cebu IT Park, Lahug')
    expect(itPark).not.toBeNull()
    expect(itPark?.source).toBe('district')
    expect(itPark?.latitude).toBeCloseTo(10.3304, 3)

    const talamban = findCebuDistrictFallback('Near USC Talamban Gate')
    expect(talamban).not.toBeNull()
    expect(talamban?.matchedLabel).toContain('Talamban')
  })

  it('returns null for too-short or unrelated strings', () => {
    expect(findCebuDistrictFallback('ab')).toBeNull()
    expect(findCebuDistrictFallback('Unknown Street Somewhere')).toBeNull()
  })

  it('formats Nominatim reverse geocode address objects concisely', () => {
    const formatted = formatNominatimAddress({
      address: {
        house_number: '12',
        road: 'Salinas Drive',
        suburb: 'Lahug',
        city: 'Cebu City',
      },
    })
    expect(formatted).toBe('12 Salinas Drive, Lahug, Cebu City')
  })

  it('falls back to display_name when structured address is absent', () => {
    const formatted = formatNominatimAddress({
      display_name:
        'Gov. M. Cuenco Ave, Banilad, Cebu City, Central Visayas, Philippines',
    })
    expect(formatted).toBe('Gov. M. Cuenco Ave, Banilad, Cebu City')
  })

  it('finds the nearest known Metro Cebu district label for coordinates', () => {
    const label = nearestCebuDistrictLabel(10.3305, 123.9065)
    expect(label).toContain('Cebu IT Park')
  })
})
