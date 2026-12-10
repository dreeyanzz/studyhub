/**
 * Two-way Address <-> Map Pin geocoding helpers scoped to Metro Cebu / Philippines (H1).
 *
 * Uses OpenStreetMap Nominatim when online and falls back cleanly to a curated
 * Metro Cebu district & campus coordinate dictionary so Hosts always get fast,
 * accurate pin placement and reverse address suggestions.
 */

import { CEBU_CAMPUSES } from '@/lib/geo/campuses'
import { haversineDistance } from '@/lib/geo/haversine'

export interface CebuDistrictPreset {
  id: string
  label: string
  keywords: readonly string[]
  latitude: number
  longitude: number
  city: string
}

export const CEBU_DISTRICTS: readonly CebuDistrictPreset[] = [
  {
    id: 'it-park',
    label: 'Cebu IT Park, Lahug',
    keywords: ['it park', 'apás', 'apas', 'salinas', 'lahug', 'jose maria del mar'],
    latitude: 10.3304,
    longitude: 123.9064,
    city: 'Cebu City',
  },
  {
    id: 'ayala-cbp',
    label: 'Cebu Business Park, Ayala',
    keywords: ['business park', 'ayala', 'cardinal rosales', 'archbishop reyes', 'luz'],
    latitude: 10.3173,
    longitude: 123.9058,
    city: 'Cebu City',
  },
  {
    id: 'banilad',
    label: 'Banilad',
    keywords: ['banilad', 'gov cuenco', 'cuenco', 'maria luisa', 'btc'],
    latitude: 10.3418,
    longitude: 123.9117,
    city: 'Cebu City',
  },
  {
    id: 'talamban',
    label: 'Talamban',
    keywords: ['talamban', 'nasipit', 'usc tc', 'usc talamban', 'san carlos talamban'],
    latitude: 10.3522,
    longitude: 123.9136,
    city: 'Cebu City',
  },
  {
    id: 'fuente-capitol',
    label: 'Fuente Osmeña / Capitol Site',
    keywords: [
      'fuente',
      'osmena',
      'osmeña',
      'capitol',
      'escario',
      'jones',
      'mango',
      'general maxilom',
    ],
    latitude: 10.3103,
    longitude: 123.8931,
    city: 'Cebu City',
  },
  {
    id: 'urgello-sambag',
    label: 'Urgello / Sambag',
    keywords: ['urgello', 'sambag', 'swu', 'southwestern', 'private'],
    latitude: 10.3032,
    longitude: 123.8906,
    city: 'Cebu City',
  },
  {
    id: 'colon-downtown',
    label: 'Colon / Downtown Cebu',
    keywords: [
      'colon',
      'sanciangko',
      'pelaez',
      'junquera',
      'usc main',
      'uc main',
      'usjr',
      'magallanes',
    ],
    latitude: 10.2968,
    longitude: 123.8981,
    city: 'Cebu City',
  },
  {
    id: 'n-bacalso-citu',
    label: 'N. Bacalso / Labangon',
    keywords: ['bacalso', 'cit-u', 'citu', 'labangon', 'katipunan', 'tres de abril'],
    latitude: 10.2945,
    longitude: 123.8813,
    city: 'Cebu City',
  },
  {
    id: 'mabolo',
    label: 'Mabolo',
    keywords: [
      'mabolo',
      'f cabahug',
      'cabahug',
      'pope john paul',
      'juan luna',
      'sm city cebu',
    ],
    latitude: 10.3204,
    longitude: 123.9125,
    city: 'Cebu City',
  },
  {
    id: 'mandaue',
    label: 'Mandaue City',
    keywords: [
      'mandaue',
      'a.s. fortuna',
      'as fortuna',
      'subangdaku',
      'tipolo',
      'banilad mandaue',
      'parkmall',
      'cdu',
      'north reclamation',
    ],
    latitude: 10.3236,
    longitude: 123.9223,
    city: 'Mandaue City',
  },
  {
    id: 'lapu-lapu',
    label: 'Lapu-Lapu / Mactan',
    keywords: ['lapu-lapu', 'lapu lapu', 'mactan', 'pusok', 'basak', 'maribago', 'mepz'],
    latitude: 10.3103,
    longitude: 123.9494,
    city: 'Lapu-Lapu City',
  },
  {
    id: 'talisay',
    label: 'Talisay City',
    keywords: ['talisay', 'tabunok', 'bulacao', 'lawaaan', 'lawaan', 'srp'],
    latitude: 10.2447,
    longitude: 123.8494,
    city: 'Talisay City',
  },
] as const

export interface ForwardGeocodeResult {
  latitude: number
  longitude: number
  matchedLabel: string
  source: 'nominatim' | 'district'
}

export interface ReverseGeocodeResult {
  address: string
  source: 'nominatim' | 'district'
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Matches an address string against known Metro Cebu districts and campuses.
 * Used as an instant offline/fallback coordinate resolver when Nominatim has no match.
 */
export function findCebuDistrictFallback(address: string): ForwardGeocodeResult | null {
  const norm = normalizeText(address)
  if (norm.length < 3) return null

  for (const district of CEBU_DISTRICTS) {
    for (const kw of district.keywords) {
      if (norm.includes(normalizeText(kw))) {
        return {
          latitude: district.latitude,
          longitude: district.longitude,
          matchedLabel: `${district.label}, ${district.city}`,
          source: 'district',
        }
      }
    }
  }

  for (const campus of CEBU_CAMPUSES) {
    if (
      norm.includes(normalizeText(campus.name)) ||
      campus.aliases.some((alias) => norm.includes(normalizeText(alias)))
    ) {
      return {
        latitude: campus.latitude,
        longitude: campus.longitude,
        matchedLabel: campus.name,
        source: 'district',
      }
    }
  }

  if (norm.includes('cebu')) {
    return {
      latitude: 10.3157,
      longitude: 123.8854,
      matchedLabel: 'Cebu City',
      source: 'district',
    }
  }

  return null
}

/**
 * Formats a Nominatim reverse-geocode JSON address object into a concise,
 * Host-editable Philippine street/barangay/city string.
 */
export function formatNominatimAddress(payload: {
  display_name?: string
  address?: Record<string, string | undefined>
}): string | null {
  const addr = payload.address
  if (addr) {
    const street = [addr.house_number, addr.road].filter(Boolean).join(' ').trim()
    const landmark = addr.amenity || addr.building || addr.shop || ''
    const barangay =
      addr.neighbourhood || addr.suburb || addr.quarter || addr.village || ''
    const city = addr.city || addr.town || addr.municipality || addr.county || ''

    const parts = [street || landmark, barangay, city]
      .map((p) => p.trim())
      .filter((p, idx, arr) => p.length > 0 && arr.indexOf(p) === idx)

    if (parts.length > 0) {
      return parts.join(', ')
    }
  }

  if (payload.display_name) {
    const trimmed = payload.display_name
      .split(',')
      .slice(0, 3)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ')
    if (trimmed) return trimmed
  }

  return null
}

/** Finds the nearest known Metro Cebu district label for a coordinate pair. */
export function nearestCebuDistrictLabel(latitude: number, longitude: number): string {
  let best = CEBU_DISTRICTS[0]
  let bestDist = Infinity
  for (const district of CEBU_DISTRICTS) {
    const d = haversineDistance(
      latitude,
      longitude,
      district.latitude,
      district.longitude,
    )
    if (d < bestDist) {
      bestDist = d
      best = district
    }
  }
  return best ? `${best.label}, ${best.city}` : 'Cebu City'
}

/**
 * Forward geocodes a Host-typed address scoped to Metro Cebu / Philippines via
 * OpenStreetMap Nominatim, falling back to `findCebuDistrictFallback`.
 */
export async function geocodeCebuAddress(
  rawAddress: string,
  signal?: AbortSignal,
): Promise<ForwardGeocodeResult | null> {
  const trimmed = rawAddress.trim()
  if (trimmed.length < 4) return null

  const query = /cebu|philippines/i.test(trimmed)
    ? trimmed
    : `${trimmed}, Cebu, Philippines`
  const params = new URLSearchParams({
    format: 'jsonv2',
    q: query,
    countrycodes: 'ph',
    viewbox: '123.75,10.48,124.08,10.18',
    bounded: '0',
    limit: '1',
    addressdetails: '1',
  })

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params.toString()}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      },
    )
    if (response.ok) {
      const results = (await response.json()) as Array<{
        lat?: string
        lon?: string
        display_name?: string
        address?: Record<string, string | undefined>
      }>
      const first = results[0]
      if (first?.lat && first?.lon) {
        const lat = Number(first.lat)
        const lng = Number(first.lon)
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          return {
            latitude: lat,
            longitude: lng,
            matchedLabel: formatNominatimAddress(first) ?? first.display_name ?? trimmed,
            source: 'nominatim',
          }
        }
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return null
    }
    // Fall through to district fallback
  }

  return findCebuDistrictFallback(trimmed)
}

/**
 * Reverse geocodes a dropped/dragged Leaflet pin into a concise Metro Cebu
 * street/district address string, with nearest-district fallback.
 */
export async function reverseGeocodeCebuPin(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: latitude.toFixed(6),
    lon: longitude.toFixed(6),
    zoom: '18',
    addressdetails: '1',
  })

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      },
    )
    if (response.ok) {
      const payload = (await response.json()) as {
        display_name?: string
        address?: Record<string, string | undefined>
      }
      const formatted = formatNominatimAddress(payload)
      if (formatted) {
        return { address: formatted, source: 'nominatim' }
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
  }

  return {
    address: nearestCebuDistrictLabel(latitude, longitude),
    source: 'district',
  }
}
