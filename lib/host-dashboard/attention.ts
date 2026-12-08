// STORY-17, TSK-17.8: what the Host Dashboard's "What needs you" list and "Recent reviews" card
// show, and in what order. Pure: no database, no session, no React (AGENTS.md, lib/<domain>/).

import { computeOperatingStatus } from '@/lib/space/format'

export type AttentionSpaceStatus = 'pending' | 'verified' | 'rejected' | 'taken_down'

export interface AttentionUnitInput {
  unitId: string
  label: string
  seatState: 'available' | 'pending_payment' | 'reserved' | 'occupied'
  hostUpdatedAt: string | null
  waitWindowEndsAt: string | null
}

export interface AttentionSpaceInput {
  id: string
  name: string
  status: AttentionSpaceStatus
  opensAt: string
  closesAt: string
  units: AttentionUnitInput[]
}

export type AttentionItem =
  | {
      kind: 'arriving'
      key: string
      spaceId: string
      spaceName: string
      unitLabel: string
      waitWindowEndsAt: string
      href: string
    }
  | {
      kind: 'rejected' | 'taken_down' | 'pending'
      key: string
      spaceId: string
      spaceName: string
      href: string
    }
  | {
      kind: 'stale'
      key: string
      spaceId: string
      spaceName: string
      hostUpdatedAt: string
      href: string
    }

/**
 * A Verified Space that is open now and whose seat map the Host has not tapped for this long is
 * "out of date". Nothing set a number before; two hours is this design's assumption (TSK-17.8),
 * measured on `host_updated_at`, which only the Host's own taps move (D-051).
 */
export const STALE_SEAT_MAP_AFTER_MS = 2 * 60 * 60 * 1000

/** At most this many lines show; the rest are "and N more" (design §3). */
export const ATTENTION_LIMIT = 5

/**
 * The Dashboard's to-do list, most urgent first:
 * 1. Seekers on their way (a Reserved unit with a running wait window), soonest deadline first.
 * 2. Spaces that need the Host to act: not approved, then taken down.
 * 3. Seat maps out of date, oldest first.
 * 4. Spaces waiting for verification, which need nothing from the Host but are worth knowing.
 */
export function buildAttentionItems(
  spaces: AttentionSpaceInput[],
  now: Date = new Date(),
): AttentionItem[] {
  const arriving: Extract<AttentionItem, { kind: 'arriving' }>[] = []
  const rejected: AttentionItem[] = []
  const takenDown: AttentionItem[] = []
  const stale: Extract<AttentionItem, { kind: 'stale' }>[] = []
  const pending: AttentionItem[] = []

  for (const space of spaces) {
    if (space.status === 'rejected') {
      rejected.push({
        kind: 'rejected',
        key: `rejected-${space.id}`,
        spaceId: space.id,
        spaceName: space.name,
        href: '/host/spaces',
      })
      continue
    }
    if (space.status === 'taken_down') {
      takenDown.push({
        kind: 'taken_down',
        key: `taken-down-${space.id}`,
        spaceId: space.id,
        spaceName: space.name,
        href: '/host/spaces',
      })
      continue
    }
    if (space.status === 'pending') {
      pending.push({
        kind: 'pending',
        key: `pending-${space.id}`,
        spaceId: space.id,
        spaceName: space.name,
        href: '/host/spaces',
      })
      continue
    }

    // Verified: holds can exist, and Seekers read its freshness label.
    for (const unit of space.units) {
      if (
        unit.seatState === 'reserved' &&
        unit.waitWindowEndsAt &&
        new Date(unit.waitWindowEndsAt).getTime() > now.getTime()
      ) {
        arriving.push({
          kind: 'arriving',
          key: `arriving-${unit.unitId}`,
          spaceId: space.id,
          spaceName: space.name,
          unitLabel: unit.label,
          waitWindowEndsAt: unit.waitWindowEndsAt,
          href: `/host/spaces/${space.id}/check-in`,
        })
      }
    }

    const newestTap = newestTimestamp(space.units.map((u) => u.hostUpdatedAt))
    if (
      newestTap &&
      now.getTime() - newestTap.getTime() > STALE_SEAT_MAP_AFTER_MS &&
      computeOperatingStatus(space.opensAt, space.closesAt, now).isOpen
    ) {
      stale.push({
        kind: 'stale',
        key: `stale-${space.id}`,
        spaceId: space.id,
        spaceName: space.name,
        hostUpdatedAt: newestTap.toISOString(),
        href: `/host/spaces/${space.id}/occupancy`,
      })
    }
  }

  arriving.sort((a, b) => Date.parse(a.waitWindowEndsAt) - Date.parse(b.waitWindowEndsAt))
  stale.sort((a, b) => Date.parse(a.hostUpdatedAt) - Date.parse(b.hostUpdatedAt))
  const byName = (a: AttentionItem, b: AttentionItem) =>
    a.spaceName.localeCompare(b.spaceName)
  rejected.sort(byName)
  takenDown.sort(byName)
  pending.sort(byName)

  return [...arriving, ...rejected, ...takenDown, ...stale, ...pending]
}

function newestTimestamp(values: (string | null)[]): Date | null {
  let newest: number | null = null
  for (const value of values) {
    if (!value) continue
    const ms = Date.parse(value)
    if (Number.isFinite(ms) && (newest === null || ms > newest)) newest = ms
  }
  return newest === null ? null : new Date(newest)
}

export interface ReviewRowInput {
  id: string
  spaceId: string
  quietness: number
  wifiReliability: number
  cleanliness: number
  comfort: number
  comment: string | null
  createdAt: string
}

export interface RecentReview {
  id: string
  spaceId: string
  spaceName: string
  /** The mean of the four scores, to one decimal, as the Space profile shows it (STORY-13). */
  rating: number
  comment: string | null
  createdAt: string
}

export const RECENT_REVIEWS_LIMIT = 3

/** Recent reviews show at most this many characters of a comment; the Space profile has the rest. */
export const RECENT_REVIEW_COMMENT_MAX = 120

/**
 * Cuts a comment to `max` characters at the last word break, ending in "…". Done in text,
 * not with a CSS line clamp, so the comment wraps at 200% text instead of being clipped.
 */
export function shortenComment(
  comment: string,
  max: number = RECENT_REVIEW_COMMENT_MAX,
): string {
  if (comment.length <= max) return comment
  const cut = comment.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/** The newest visible reviews across the Host's Spaces, newest first. */
export function buildRecentReviews(
  rows: ReviewRowInput[],
  spaceNameById: Record<string, string>,
  limit: number = RECENT_REVIEWS_LIMIT,
): RecentReview[] {
  return [...rows]
    .filter((row) => spaceNameById[row.spaceId] !== undefined)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, limit)
    .map((row) => ({
      id: row.id,
      spaceId: row.spaceId,
      spaceName: spaceNameById[row.spaceId]!,
      rating: Number(
        (
          (row.quietness + row.wifiReliability + row.cleanliness + row.comfort) /
          4
        ).toFixed(1),
      ),
      comment: row.comment?.trim() ? shortenComment(row.comment.trim()) : null,
      createdAt: row.createdAt,
    }))
}

/** "Just now", "12 min ago", "3 hr ago", "2 d ago". */
export function formatAgo(timestamp: string | Date, now: Date = new Date()): string {
  const ms = now.getTime() - new Date(timestamp).getTime()
  if (ms < 60 * 1000) return 'Just now'
  const minutes = Math.floor(ms / (60 * 1000))
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  return `${Math.floor(hours / 24)} d ago`
}
