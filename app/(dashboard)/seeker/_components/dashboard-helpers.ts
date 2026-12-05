import type { ReservationHistoryItem } from '@/lib/data/history'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { computeOperatingStatus } from '@/lib/space/format'

export interface RotationSpace {
  spaceId: string
  spaceName: string
  lastUnitId: string | null
  lastUnitLabel: string
  visitCount: number
  lastVisitedAt: string
  avatarUrl: string | null
  isOpen: boolean | null
  availableUnits: number | null
  totalUnits: number | null
  tagIds: string[]
}

export interface StudyRhythmSummary {
  completedCount: number
  distinctSpacesCount: number
  favoriteSpaceName: string | null
  favoriteSpaceVisits: number
  usualWindow: 'Morning' | 'Afternoon' | 'Evening' | null
}

/**
 * Aggregates a Seeker's reservation history into their top most-visited listed
 * Spaces (sorted by visit frequency, then recency), crossed against live
 * verified Space availability for 1-tap "Hold again" (D-077).
 */
export function buildRotationSpaces(
  items: ReservationHistoryItem[],
  verifiedById: Map<string, VerifiedSpaceSearchResult>,
  limit = 3,
): RotationSpace[] {
  const bySpace = new Map<string, RotationSpace>()

  for (const item of items) {
    if (!item.spaceListed) continue
    const existing = bySpace.get(item.spaceId)
    if (existing) {
      existing.visitCount += 1
      continue
    }

    const live = verifiedById.get(item.spaceId)
    const status = live ? computeOperatingStatus(live.opens_at, live.closes_at) : null

    bySpace.set(item.spaceId, {
      spaceId: item.spaceId,
      spaceName: item.spaceName,
      lastUnitId: item.unitId,
      lastUnitLabel: item.unitLabel,
      visitCount: 1,
      lastVisitedAt: item.createdAt,
      avatarUrl: live?.avatar_url ?? item.spaceAvatarUrl ?? null,
      isOpen: status ? status.isOpen : null,
      availableUnits:
        typeof live?.available_units === 'number' ? live.available_units : null,
      totalUnits: typeof live?.total_units === 'number' ? live.total_units : null,
      tagIds: live ? live.curated_tags.map((t) => t.id) : [],
    })
  }

  return [...bySpace.values()]
    .sort((a, b) => {
      if (b.visitCount !== a.visitCount) return b.visitCount - a.visitCount
      return new Date(b.lastVisitedAt).getTime() - new Date(a.lastVisitedAt).getTime()
    })
    .slice(0, limit)
}

/**
 * Purely derives a Seeker's personal study rhythm from real reservation history
 * (zero invented stats; Asia/Manila UTC+8 per D-048).
 */
export function computeStudyRhythm(items: ReservationHistoryItem[]): StudyRhythmSummary {
  const completedCount = items.filter(
    (item) => item.reservationStatus === 'completed',
  ).length
  const spaceCounts = new Map<string, { name: string; count: number }>()
  const buckets = { Morning: 0, Afternoon: 0, Evening: 0 }

  for (const item of items) {
    const prev = spaceCounts.get(item.spaceId)
    if (prev) {
      prev.count += 1
    } else {
      spaceCounts.set(item.spaceId, { name: item.spaceName, count: 1 })
    }

    const dt = new Date(item.createdAt)
    if (!Number.isNaN(dt.getTime())) {
      const manilaHour = (dt.getUTCHours() + 8) % 24
      if (manilaHour >= 5 && manilaHour < 12) buckets.Morning += 1
      else if (manilaHour >= 12 && manilaHour < 18) buckets.Afternoon += 1
      else buckets.Evening += 1
    }
  }

  let favoriteSpaceName: string | null = null
  let favoriteSpaceVisits = 0
  for (const entry of spaceCounts.values()) {
    if (entry.count > favoriteSpaceVisits) {
      favoriteSpaceName = entry.name
      favoriteSpaceVisits = entry.count
    }
  }

  let usualWindow: 'Morning' | 'Afternoon' | 'Evening' | null = null
  const maxBucket = Math.max(buckets.Morning, buckets.Afternoon, buckets.Evening)
  if (maxBucket > 0) {
    if (buckets.Afternoon === maxBucket) usualWindow = 'Afternoon'
    else if (buckets.Morning === maxBucket) usualWindow = 'Morning'
    else usualWindow = 'Evening'
  }

  return {
    completedCount,
    distinctSpacesCount: spaceCounts.size,
    favoriteSpaceName,
    favoriteSpaceVisits,
    usualWindow,
  }
}
