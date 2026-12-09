import type { HostSpaceMetrics } from '@/lib/data/host-analytics'
import {
  getManilaMinutesFromDate,
  isSpaceOpen24h,
  isSpaceOpenNow,
  type VerifiedSpaceSearchResult,
} from '@/lib/data/spaces'
import { CEBU_CAMPUSES } from '@/lib/geo/campuses'
import { haversineDistance } from '@/lib/geo/haversine'
import { formatDateTime, formatOpeningHours } from '@/lib/space/format'
import type { Database } from '@/lib/supabase/database.types'

import { formatSearchableDates, scoreSmartMatch } from './smart-match'
import type { SmartSearchSuggestion } from './types'

type SpaceStatus = Database['public']['Enums']['space_status']
type PriceTier = Database['public']['Enums']['price_tier']

/** Suggestions may be loose; the lists they sit over filter strictly (STORY-17). */
const SUGGESTION_MATCH = { fuzzy: true } as const

function formatPriceTierLabel(tier: PriceTier): string {
  switch (tier) {
    case 'free':
      return 'Free'
    case 'budget':
      return 'Budget (₱)'
    case 'standard':
      return 'Standard (₱₱)'
    case 'premium':
      return 'Premium (₱₱₱)'
  }
}

function formatHostStatusLabel(status: SpaceStatus): string {
  switch (status) {
    case 'verified':
      return 'Verified'
    case 'pending':
      return 'Pending verification'
    case 'rejected':
      return 'Rejected'
    case 'taken_down':
      return 'Taken down'
  }
}

function hostStatusTone(status: SpaceStatus): SmartSearchSuggestion['badgeTone'] {
  switch (status) {
    case 'verified':
      return 'emerald'
    case 'pending':
      return 'brass'
    case 'rejected':
    case 'taken_down':
      return 'danger'
  }
}

/**
 * Searchable fields for a Verified Space used across both Seeker Smart Search
 * suggestions and Discovery client-side filtering.
 */
export function getSeekerSpaceSearchFields(
  space: VerifiedSpaceSearchResult,
  nowManilaMinutes: number,
): string[] {
  const isOpen = isSpaceOpenNow(space.opens_at, space.closes_at, nowManilaMinutes)
  const is24h = isSpaceOpen24h(space.opens_at, space.closes_at)
  const hoursText = formatOpeningHours(space.opens_at, space.closes_at)

  return [
    space.name,
    space.address,
    space.description ?? '',
    formatPriceTierLabel(space.price_tier),
    hoursText,
    is24h ? '24h 24/7 open 24 hours' : '',
    isOpen ? 'open now' : 'closed',
    ...space.curated_tags.map((t) => `${t.label} ${t.category}`),
    ...space.custom_tags,
  ]
}

export interface BuildSeekerSuggestionsOptions {
  now?: Date
  onSelectSpace?: (space: VerifiedSpaceSearchResult) => void
  onSelectCampus?: (campusName: string) => void
  limit?: number
}

/**
 * Builds ranked 3-level Smart Search suggestions for Seekers (verified Spaces +
 * matching Metro Cebu campuses) with Level 2 Quick Preview and Level 3 nested
 * amenities, ratings, full address, and nearby Spaces.
 */
export function buildSeekerSpaceSuggestions(
  spaces: readonly VerifiedSpaceSearchResult[],
  query: string,
  options: BuildSeekerSuggestionsOptions = {},
): { items: SmartSearchSuggestion[]; totalMatches: number } {
  const now = options.now ?? new Date()
  const nowManilaMinutes = getManilaMinutesFromDate(now)
  const trimmed = query.trim()
  const limit = options.limit ?? 6

  const rankedSpaces: Array<{ space: VerifiedSpaceSearchResult; score: number }> = []

  for (const space of spaces) {
    const isOpen = isSpaceOpenNow(space.opens_at, space.closes_at, nowManilaMinutes)
    if (!trimmed) {
      const openBoost = isOpen ? 40 : 0
      const availBoost =
        typeof space.available_units === 'number'
          ? Math.min(20, space.available_units)
          : 0
      const ratingBoost = Math.round((space.avg_overall ?? 0) * 5)
      rankedSpaces.push({ space, score: 10 + openBoost + availBoost + ratingBoost })
      continue
    }

    const score = scoreSmartMatch(
      trimmed,
      getSeekerSpaceSearchFields(space, nowManilaMinutes),
      SUGGESTION_MATCH,
    )
    if (score > 0) {
      rankedSpaces.push({ space, score: score + (isOpen ? 4 : 0) })
    }
  }

  const rankedCampuses: Array<{
    campus: (typeof CEBU_CAMPUSES)[number]
    score: number
    nearbySpaces: Array<{ space: VerifiedSpaceSearchResult; distKm: number }>
  }> = []

  if (trimmed.length >= 2) {
    for (const campus of CEBU_CAMPUSES) {
      const score = scoreSmartMatch(
        trimmed,
        [campus.name, ...campus.aliases],
        SUGGESTION_MATCH,
      )
      if (score > 0) {
        const nearbySpaces = spaces
          .filter((s) => s.latitude !== null && s.longitude !== null)
          .map((s) => ({
            space: s,
            distKm:
              Math.round(
                haversineDistance(
                  campus.latitude,
                  campus.longitude,
                  s.latitude!,
                  s.longitude!,
                ) * 10,
              ) / 10,
          }))
          .filter((entry) => entry.distKm <= campus.radiusKm)
          .sort((a, b) => a.distKm - b.distKm)

        rankedCampuses.push({ campus, score: score + 2, nearbySpaces })
      }
    }
  }

  const combined: Array<{ score: number; suggestion: SmartSearchSuggestion }> = []

  for (const { campus, score, nearbySpaces } of rankedCampuses) {
    const topNearby = nearbySpaces.slice(0, 4)
    combined.push({
      score,
      suggestion: {
        id: `campus-${campus.id}`,
        category: 'Campus',
        title: campus.name,
        subtitle: `Search verified Spaces within ${campus.radiusKm} km`,
        badge: `${nearbySpaces.length} nearby`,
        badgeTone: nearbySpaces.length > 0 ? 'emerald' : 'neutral',
        meta: `${campus.radiusKm} km radius`,
        details: [
          {
            label: 'Verified Spaces',
            value:
              nearbySpaces.length === 1
                ? '1 Space nearby'
                : `${nearbySpaces.length} Spaces nearby`,
            tone: nearbySpaces.length > 0 ? 'emerald' : 'muted',
          },
          { label: 'Search radius', value: `${campus.radiusKm} km` },
          {
            label: 'Also matched by',
            value: campus.aliases.slice(0, 3).join(', '),
          },
          {
            label: 'Closest Space',
            value: topNearby[0]
              ? `${topNearby[0].space.name} (${topNearby[0].distKm} km)`
              : 'Browse full map',
          },
        ],
        nestedTitle:
          topNearby.length > 0
            ? `Nearby verified Spaces (${topNearby.length})`
            : 'Campus search tips',
        nestedItems:
          topNearby.length > 0
            ? topNearby.map(({ space, distKm }) => ({
                id: space.id,
                label: `${distKm} km away`,
                value: space.name,
                href: `/spaces/${space.id}`,
              }))
            : [
                {
                  id: 'expand-radius',
                  label: 'Tip',
                  value: 'Open the map to explore nearby Cebu districts',
                },
              ],
        primaryAction: options.onSelectCampus
          ? {
              label: `Search near ${campus.aliases[0]?.toUpperCase() ?? campus.name}`,
              onClick: () => options.onSelectCampus?.(campus.name),
            }
          : {
              label: 'Explore Spaces near campus',
              href: `/spaces?q=${encodeURIComponent(campus.name)}`,
            },
        href: `/spaces?q=${encodeURIComponent(campus.name)}`,
        onSelect: options.onSelectCampus
          ? () => options.onSelectCampus?.(campus.name)
          : undefined,
      },
    })
  }

  for (const { space, score } of rankedSpaces) {
    const isOpen = isSpaceOpenNow(space.opens_at, space.closes_at, nowManilaMinutes)
    const hoursLabel = formatOpeningHours(space.opens_at, space.closes_at)
    const hasUnitCounts =
      typeof space.available_units === 'number' && typeof space.total_units === 'number'
    const seatsText = hasUnitCounts
      ? `${space.available_units} of ${space.total_units} open`
      : 'Check seat map'
    const ratingText =
      space.review_count > 0 && space.avg_overall !== null
        ? `${space.avg_overall.toFixed(1)} / 5 (${space.review_count} ${
            space.review_count === 1 ? 'review' : 'reviews'
          })`
        : 'No reviews yet'

    const allTagLabels = [...space.curated_tags.map((t) => t.label), ...space.custom_tags]

    combined.push({
      score,
      suggestion: {
        id: `space-${space.id}`,
        category: 'Study Space',
        title: space.name,
        subtitle: space.address,
        badge: hasUnitCounts
          ? `${space.available_units} open`
          : isOpen
            ? 'Open now'
            : 'Closed',
        badgeTone:
          hasUnitCounts && (space.available_units ?? 0) > 0
            ? 'emerald'
            : isOpen
              ? 'brass'
              : 'neutral',
        meta: isOpen ? 'Open now' : 'Closed now',
        details: [
          {
            label: 'Availability',
            value: seatsText,
            tone: hasUnitCounts && (space.available_units ?? 0) > 0 ? 'emerald' : 'muted',
          },
          { label: 'Price tier', value: formatPriceTierLabel(space.price_tier) },
          { label: 'Hours', value: hoursLabel },
          {
            label: 'Community rating',
            value: ratingText,
            tone: space.review_count > 0 ? 'brass' : 'muted',
          },
        ],
        nestedTitle: 'More details & amenities',
        nestedTags: allTagLabels.slice(0, 6),
        nestedItems: [
          { id: 'address', label: 'Address', value: space.address },
          ...(space.description
            ? [
                {
                  id: 'summary',
                  label: 'Overview',
                  value:
                    space.description.length > 90
                      ? `${space.description.slice(0, 87)}…`
                      : space.description,
                },
              ]
            : []),
          ...(space.distance_km !== null
            ? [
                {
                  id: 'distance',
                  label: 'Distance',
                  value: `${space.distance_km} km away`,
                },
              ]
            : []),
          ...(space.host_updated_at
            ? [
                {
                  id: 'freshness',
                  label: 'Map updated',
                  value: formatDateTime(space.host_updated_at),
                },
              ]
            : []),
        ],
        primaryAction: {
          label: 'View Space & seat map',
          href: `/spaces/${space.id}`,
        },
        href: `/spaces/${space.id}`,
        onSelect: options.onSelectSpace
          ? () => options.onSelectSpace?.(space)
          : undefined,
      },
    })
  }

  combined.sort((a, b) => b.score - a.score)

  return {
    items: combined.slice(0, limit).map((c) => c.suggestion),
    totalMatches: combined.length,
  }
}

export interface HostSmartSpaceItem {
  id: string
  name: string
  description: string | null
  address: string
  opens_at: string
  closes_at: string
  status: SpaceStatus
  status_reason: string | null
  updated_at: string
}

export interface HostSmartSetupStatus {
  hasUnits: boolean
  hasPhotos: boolean
  hasTags: boolean
}

export interface BuildHostSuggestionsOptions {
  setupBySpaceId?: Record<string, HostSmartSetupStatus>
  analyticsBySpaceId?: Record<string, HostSpaceMetrics>
  canCreate?: boolean
  onSelectSpace?: (space: HostSmartSpaceItem) => void
  limit?: number
}

/**
 * Searchable fields for a Host Space (name, address, description, status, hours, dates).
 */
export function getHostSpaceSearchFields(space: HostSmartSpaceItem): string[] {
  return [
    space.name,
    space.address,
    space.description ?? '',
    formatHostStatusLabel(space.status),
    space.status.replace('_', ' '),
    space.status_reason ?? '',
    formatOpeningHours(space.opens_at, space.closes_at),
    formatSearchableDates(space.updated_at),
  ]
}

/**
 * Builds ranked 3-level Smart Search suggestions for Host `/host/spaces` with Level 2
 * operational preview (verification status, unit counts, utilization, last updated)
 * and Level 3 nested context + 1-click links to Occupancy, Check-in, Seat Map, Photos.
 */
export function buildHostSpaceSuggestions(
  spaces: readonly HostSmartSpaceItem[],
  query: string,
  options: BuildHostSuggestionsOptions = {},
): { items: SmartSearchSuggestion[]; totalMatches: number } {
  const trimmed = query.trim()
  const limit = options.limit ?? 6
  const canCreate = options.canCreate ?? true

  const ranked: Array<{ space: HostSmartSpaceItem; score: number }> = []

  for (const space of spaces) {
    if (!trimmed) {
      const statusBoost =
        space.status === 'verified' ? 20 : space.status === 'pending' ? 10 : 5
      ranked.push({ space, score: statusBoost })
      continue
    }
    const score = scoreSmartMatch(
      trimmed,
      getHostSpaceSearchFields(space),
      SUGGESTION_MATCH,
    )
    if (score > 0) {
      ranked.push({ space, score })
    }
  }

  ranked.sort((a, b) => b.score - a.score)

  const items: SmartSearchSuggestion[] = ranked.slice(0, limit).map(({ space }) => {
    const metrics = options.analyticsBySpaceId?.[space.id]
    const setup = options.setupBySpaceId?.[space.id]
    const statusLabel = formatHostStatusLabel(space.status)
    const hoursLabel = formatOpeningHours(space.opens_at, space.closes_at)

    const unitsSummary = metrics
      ? `${metrics.availableUnits} / ${metrics.totalUnits} available`
      : setup?.hasUnits
        ? 'Seat map configured'
        : 'No units yet'

    const activeSummary = metrics
      ? `${metrics.occupiedUnits} occupied · ${metrics.reservedUnits} reserved`
      : 'Open Occupancy to manage'

    const setupDoneCount = setup
      ? [setup.hasUnits, setup.hasPhotos, setup.hasTags].filter(Boolean).length
      : null

    const quickLinks = canCreate
      ? [
          { label: 'Occupancy', href: `/host/spaces/${space.id}/occupancy` },
          { label: 'Check-in desk', href: `/host/spaces/${space.id}/check-in` },
          { label: 'Seat map', href: `/host/spaces/${space.id}/seat-map` },
          { label: 'Rates', href: `/host/spaces/${space.id}/packages` },
          { label: 'Photos', href: `/host/spaces/${space.id}/photos` },
        ]
      : space.status === 'verified'
        ? [{ label: 'Public Space', href: `/spaces/${space.id}` }]
        : []

    return {
      id: `host-space-${space.id}`,
      category: 'Your Space',
      title: space.name,
      subtitle: space.address,
      badge: statusLabel,
      badgeTone: hostStatusTone(space.status),
      meta: metrics ? `${metrics.utilizationPercent}% busy` : hoursLabel,
      details: [
        {
          label: 'Verification',
          value: statusLabel,
          tone:
            space.status === 'verified'
              ? 'emerald'
              : space.status === 'pending'
                ? 'brass'
                : 'muted',
        },
        {
          label: 'Units',
          value: unitsSummary,
          tone: metrics && metrics.availableUnits > 0 ? 'emerald' : 'default',
        },
        { label: 'Current state', value: activeSummary },
        { label: 'Updated', value: formatDateTime(space.updated_at), tone: 'muted' },
      ],
      nestedTitle: 'More context & workspace shortcuts',
      nestedTags: setup
        ? [
            setup.hasUnits ? 'Seat map ready' : 'Seat map needed',
            setup.hasPhotos ? 'Photos added' : 'Photos needed',
            setup.hasTags ? 'Tags added' : 'Tags needed',
          ]
        : undefined,
      nestedItems: [
        { id: 'address', label: 'Address', value: space.address },
        { id: 'hours', label: 'Operating hours', value: hoursLabel },
        ...(setupDoneCount !== null
          ? [
              {
                id: 'setup',
                label: 'Listing setup',
                value: `${setupDoneCount} of 3 steps complete`,
              },
            ]
          : []),
        ...(metrics && metrics.reviewCount > 0 && metrics.averageRating !== null
          ? [
              {
                id: 'rating',
                label: 'Guest rating',
                value: `${metrics.averageRating.toFixed(1)} / 5 (${metrics.reviewCount} reviews)`,
              },
            ]
          : []),
        ...(space.status_reason
          ? [
              {
                id: 'reason',
                label: 'Review note',
                value: space.status_reason,
              },
            ]
          : []),
      ],
      quickLinks,
      primaryAction: canCreate
        ? {
            label: 'Open Occupancy console',
            href: `/host/spaces/${space.id}/occupancy`,
          }
        : space.status === 'verified'
          ? {
              label: 'View public Space',
              href: `/spaces/${space.id}`,
            }
          : undefined,
      onSelect: options.onSelectSpace ? () => options.onSelectSpace?.(space) : undefined,
    }
  })

  return {
    items,
    totalMatches: ranked.length,
  }
}
