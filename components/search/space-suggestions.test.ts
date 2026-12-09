import { describe, expect, it } from 'vitest'

import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'

import {
  buildHostSpaceSuggestions,
  buildSeekerSpaceSuggestions,
  type HostSmartSpaceItem,
} from './space-suggestions'

const sampleSeekerSpaces: VerifiedSpaceSearchResult[] = [
  {
    id: 'space-1',
    name: 'Hub Cebu IT Park',
    description: 'Bright coworking desks with fiber internet.',
    address: 'Cebu IT Park, Lahug, Cebu City',
    opens_at: '00:00:00',
    closes_at: '00:00:00',
    latitude: 10.3302,
    longitude: 123.9064,
    price_tier: 'standard',
    distance_km: 1.2,
    curated_tags: [
      { id: 'wifi_fast', label: 'Wi-Fi: Fast (50+ Mbps)', category: 'wifi' },
      { id: 'outlets_all', label: 'Outlets: Every Seat', category: 'power' },
    ],
    custom_tags: ['quiet-pods'],
    review_count: 14,
    avg_overall: 4.8,
    available_units: 9,
    total_units: 14,
    host_updated_at: '2026-11-28T06:00:00Z',
  },
  {
    id: 'space-2',
    name: 'Kapihan Study Hub',
    description: 'Calm study hall near Talamban campus.',
    address: 'Talamban, Cebu City',
    opens_at: '08:00:00',
    closes_at: '22:00:00',
    latitude: 10.3545,
    longitude: 123.9118,
    price_tier: 'budget',
    distance_km: 0.4,
    curated_tags: [{ id: 'noise_quiet', label: 'Quiet Study Zone', category: 'noise' }],
    custom_tags: ['coffee'],
    review_count: 3,
    avg_overall: 4.4,
    available_units: 4,
    total_units: 10,
    host_updated_at: '2026-11-28T07:00:00Z',
  },
]

const sampleHostSpaces: HostSmartSpaceItem[] = [
  {
    id: 'host-1',
    name: 'Dongque Study Hub',
    description: 'Quiet seats near downtown Cebu',
    address: 'Osmena Blvd, Cebu City',
    opens_at: '07:00:00',
    closes_at: '23:00:00',
    status: 'verified',
    status_reason: null,
    updated_at: '2026-11-28T08:00:00Z',
  },
  {
    id: 'host-2',
    name: 'Sulok Lounge',
    description: 'Pending coworking space',
    address: 'Banilad, Cebu City',
    opens_at: '00:00:00',
    closes_at: '00:00:00',
    status: 'pending',
    status_reason: null,
    updated_at: '2026-11-20T08:00:00Z',
  },
]

describe('components/search/space-suggestions (STORY-17)', () => {
  it('ranks incremental Seeker queries ("hu" -> "hub") with Level 2 details and Level 3 nested tags', () => {
    const result = buildSeekerSpaceSuggestions(sampleSeekerSpaces, 'hub', {
      now: new Date('2026-11-28T04:00:00Z'), // 12:00 Manila
    })

    expect(result.totalMatches).toBe(2)
    expect(result.items[0]?.title).toBe('Hub Cebu IT Park')
    expect(result.items[1]?.title).toBe('Kapihan Study Hub')
    expect(result.items[0]?.details.some((d) => d.value === '9 of 14 open')).toBe(true)
    expect(result.items[0]?.nestedTags).toContain('Wi-Fi: Fast (50+ Mbps)')
    expect(result.items[0]?.primaryAction?.href).toBe('/spaces/space-1')
  })

  it('surfaces Cebu campuses and their nearby verified Spaces in Level 3 when typing "usc"', () => {
    const result = buildSeekerSpaceSuggestions(sampleSeekerSpaces, 'usc')
    const talamban = result.items.find((item) => item.id === 'campus-usc-tc')

    expect(talamban).toBeDefined()
    expect(talamban?.category).toBe('Campus')
    expect(talamban?.badge).toBe('2 nearby')
    expect(talamban?.nestedItems?.[0]?.value).toBe('Kapihan Study Hub')
    expect(talamban?.nestedItems?.[0]?.href).toBe('/spaces/space-2')
    expect(talamban?.nestedItems?.[1]?.value).toBe('Hub Cebu IT Park')
  })

  it('matches general amenity queries like "wifi" and "quiet"', () => {
    const wifiResult = buildSeekerSpaceSuggestions(sampleSeekerSpaces, 'wifi')
    expect(wifiResult.items.map((i) => i.title)).toEqual(['Hub Cebu IT Park'])

    const quietResult = buildSeekerSpaceSuggestions(sampleSeekerSpaces, 'quiet')
    expect(quietResult.totalMatches).toBe(2)
  })

  it('builds Host Space suggestions with status, metrics, setup tags, and workspace quick links', () => {
    const result = buildHostSpaceSuggestions(sampleHostSpaces, 'dong', {
      canCreate: true,
      setupBySpaceId: {
        'host-1': { hasUnits: true, hasPhotos: true, hasTags: false },
      },
      analyticsBySpaceId: {
        'host-1': {
          spaceId: 'host-1',
          spaceName: 'Dongque Study Hub',
          status: 'verified',
          totalUnits: 17,
          availableUnits: 15,
          occupiedUnits: 2,
          reservedUnits: 0,
          pendingPaymentUnits: 0,
          activeHoldsCount: 0,
          utilizationPercent: 12,
          reviewCount: 4,
          averageRating: 4.6,
        },
      },
    })

    expect(result.totalMatches).toBe(1)
    expect(result.items[0]?.title).toBe('Dongque Study Hub')
    expect(result.items[0]?.badge).toBe('Verified')
    expect(result.items[0]?.details.some((d) => d.value === '15 / 17 available')).toBe(
      true,
    )
    expect(result.items[0]?.nestedTags).toEqual([
      'Seat map ready',
      'Photos added',
      'Tags needed',
    ])
    expect(result.items[0]?.quickLinks?.map((q) => q.label)).toEqual([
      'Occupancy',
      'Check-in desk',
      'Seat map',
      'Rates',
      'Photos',
    ])
  })
})
