import type { CuratedTagOption } from '@/app/(dashboard)/host/spaces/[spaceId]/tags/_components/tag-form'
import type { Database } from '@/lib/supabase/database.types'
import type { createClient } from '@/lib/supabase/server'

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>
export type SpaceStatus = Database['public']['Enums']['space_status']

export interface HostSpaceMetrics {
  spaceId: string
  spaceName: string
  status: SpaceStatus
  totalUnits: number
  availableUnits: number
  occupiedUnits: number
  reservedUnits: number
  pendingPaymentUnits: number
  activeHoldsCount: number
  utilizationPercent: number
  reviewCount: number
  averageRating: number | null
}

export interface HostPortalAnalytics {
  totalSpaces: number
  verifiedSpaces: number
  pendingSpaces: number
  needsActionSpaces: number
  totalUnits: number
  availableUnits: number
  occupiedUnits: number
  reservedUnits: number
  pendingPaymentUnits: number
  activeHoldsCount: number
  overallUtilizationPercent: number
  totalReviews: number
  averageRating: number | null
  bySpaceId: Record<string, HostSpaceMetrics>
}

export interface HostSpaceRowForMetrics {
  id: string
  name: string
  status: SpaceStatus
}

export interface RawUnitStateRow {
  unit_id: string
  seat_state: 'available' | 'pending_payment' | 'reserved' | 'occupied'
  reservation_id: string | null
  host_updated_at?: string | null
  wait_window_ends_at?: string | null
}

/**
 * Reads each Space's unit states through `public.unit_states` (N15/D-057), once, so the
 * Dashboard's charts and its "What needs you" list share one round of calls (TSK-17.8).
 */
export async function fetchHostUnitStates(
  supabase: ServerSupabaseClient,
  spaceIds: string[],
): Promise<Record<string, RawUnitStateRow[]>> {
  const results = await Promise.all(
    spaceIds.map((spaceId) =>
      supabase.rpc('unit_states', { p_space_id: spaceId }).then((res) => ({
        spaceId,
        rows: (res.data ?? []) as RawUnitStateRow[],
      })),
    ),
  )
  const bySpaceId: Record<string, RawUnitStateRow[]> = {}
  for (const entry of results) bySpaceId[entry.spaceId] = entry.rows
  return bySpaceId
}

/**
 * Pure aggregator for per-Space and portfolio Host telemetry (unit states via
 * public.unit_states RPC and visible reviews). Kept pure so it stays 100% unit-testable.
 */
export function buildHostPortfolioAnalytics(
  spaces: HostSpaceRowForMetrics[],
  unitStatesBySpaceId: Record<string, RawUnitStateRow[]>,
  reviewScoresBySpaceId: Record<string, number[]>,
): HostPortalAnalytics {
  const bySpaceId: Record<string, HostSpaceMetrics> = {}

  let totalUnits = 0
  let availableUnits = 0
  let occupiedUnits = 0
  let reservedUnits = 0
  let pendingPaymentUnits = 0
  let activeHoldsCount = 0
  let ratingSum = 0
  let totalReviews = 0

  for (const space of spaces) {
    const unitStates = unitStatesBySpaceId[space.id] ?? []
    const spaceTotal = unitStates.length
    const spaceAvailable = unitStates.filter((u) => u.seat_state === 'available').length
    const spaceOccupied = unitStates.filter((u) => u.seat_state === 'occupied').length
    const spaceReserved = unitStates.filter((u) => u.seat_state === 'reserved').length
    const spacePendingPay = unitStates.filter(
      (u) => u.seat_state === 'pending_payment',
    ).length
    const spaceActiveHolds = unitStates.filter((u) => Boolean(u.reservation_id)).length
    const engagedUnits = spaceOccupied + spaceReserved + spacePendingPay
    const utilizationPercent =
      spaceTotal > 0 ? Math.round((engagedUnits / spaceTotal) * 100) : 0

    const scores = reviewScoresBySpaceId[space.id] ?? []
    const spaceReviewCount = scores.length
    const spaceRatingSum = scores.reduce((acc, score) => acc + score, 0)
    const averageRating =
      spaceReviewCount > 0 ? Number((spaceRatingSum / spaceReviewCount).toFixed(1)) : null

    bySpaceId[space.id] = {
      spaceId: space.id,
      spaceName: space.name,
      status: space.status,
      totalUnits: spaceTotal,
      availableUnits: spaceAvailable,
      occupiedUnits: spaceOccupied,
      reservedUnits: spaceReserved,
      pendingPaymentUnits: spacePendingPay,
      activeHoldsCount: spaceActiveHolds,
      utilizationPercent,
      reviewCount: spaceReviewCount,
      averageRating,
    }

    totalUnits += spaceTotal
    availableUnits += spaceAvailable
    occupiedUnits += spaceOccupied
    reservedUnits += spaceReserved
    pendingPaymentUnits += spacePendingPay
    activeHoldsCount += spaceActiveHolds
    totalReviews += spaceReviewCount
    ratingSum += spaceRatingSum
  }

  const verifiedSpaces = spaces.filter((s) => s.status === 'verified').length
  const pendingSpaces = spaces.filter((s) => s.status === 'pending').length
  const needsActionSpaces = spaces.filter(
    (s) => s.status === 'rejected' || s.status === 'taken_down',
  ).length

  const engagedTotal = occupiedUnits + reservedUnits + pendingPaymentUnits
  const overallUtilizationPercent =
    totalUnits > 0 ? Math.round((engagedTotal / totalUnits) * 100) : 0

  return {
    totalSpaces: spaces.length,
    verifiedSpaces,
    pendingSpaces,
    needsActionSpaces,
    totalUnits,
    availableUnits,
    occupiedUnits,
    reservedUnits,
    pendingPaymentUnits,
    activeHoldsCount,
    overallUtilizationPercent,
    totalReviews,
    averageRating:
      totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : null,
    bySpaceId,
  }
}

/**
 * Fetches live Postgres unit states (`unit_states` RPC per Space, respecting N15/D-057)
 * and visible reviews across all of the Host's Spaces.
 */
export async function getHostPortalAnalytics(
  supabase: ServerSupabaseClient,
  spaces: HostSpaceRowForMetrics[],
  prefetchedUnitStates?: Record<string, RawUnitStateRow[]>,
): Promise<HostPortalAnalytics> {
  if (spaces.length === 0) {
    return buildHostPortfolioAnalytics([], {}, {})
  }

  const spaceIds = spaces.map((s) => s.id)
  const [unitStatesBySpaceId, reviewsResult] = await Promise.all([
    prefetchedUnitStates
      ? Promise.resolve(prefetchedUnitStates)
      : fetchHostUnitStates(supabase, spaceIds),
    supabase
      .from('reviews')
      .select('space_id, quietness, wifi_reliability, cleanliness, comfort')
      .in('space_id', spaceIds)
      .eq('status', 'visible'),
  ])

  const reviewScoresBySpaceId: Record<string, number[]> = {}
  for (const row of reviewsResult.data ?? []) {
    if (!reviewScoresBySpaceId[row.space_id]) {
      reviewScoresBySpaceId[row.space_id] = []
    }
    const overall =
      (row.quietness + row.wifi_reliability + row.cleanliness + row.comfort) / 4
    if (Number.isFinite(overall)) {
      reviewScoresBySpaceId[row.space_id]!.push(overall)
    }
  }

  return buildHostPortfolioAnalytics(spaces, unitStatesBySpaceId, reviewScoresBySpaceId)
}

/**
 * Reads the curated amenity tag catalog so Step 5 of the Host Create Space Wizard
 * presents the canonical Supabase options upfront.
 */
export async function getCuratedTagsCatalog(
  supabase: ServerSupabaseClient,
): Promise<CuratedTagOption[]> {
  const { data } = await supabase
    .from('curated_tags')
    .select('id, category, label, description')
    .order('category')
    .order('display_order')
  return data ?? []
}
