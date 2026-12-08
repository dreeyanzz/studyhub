// STORY-17, TSK-17.8: the reads behind the Host Dashboard's "What needs you" list and "Recent
// reviews" card. Runs as the signed-in Host, so Row-Level Security decides what comes back (D-007):
// units of their own Spaces, and visible reviews of their Verified Spaces. No Seeker names: a Host
// cannot read other people's profiles, and the cards do not need them.

import {
  buildAttentionItems,
  buildRecentReviews,
  RECENT_REVIEWS_LIMIT,
  type AttentionItem,
  type AttentionSpaceInput,
  type AttentionSpaceStatus,
  type RecentReview,
} from '@/lib/host-dashboard/attention'

import type { RawUnitStateRow, ServerSupabaseClient } from './host-analytics'

export interface HostDashboardSpaceRow {
  id: string
  name: string
  status: AttentionSpaceStatus
  opens_at: string
  closes_at: string
}

export interface HostDashboardExtras {
  attention: AttentionItem[]
  recentReviews: RecentReview[]
  /** False when a read failed, so the cards say so instead of claiming "all caught up". */
  loaded: boolean
}

export async function getHostDashboardExtras(
  supabase: ServerSupabaseClient,
  spaces: HostDashboardSpaceRow[],
  unitStatesBySpaceId: Record<string, RawUnitStateRow[]>,
  now: Date = new Date(),
): Promise<HostDashboardExtras> {
  if (spaces.length === 0) return { attention: [], recentReviews: [], loaded: true }

  const spaceIds = spaces.map((s) => s.id)
  // unit_states() returns ids, not labels; the labels come from the Host's own units.
  const [unitsResult, reviewsResult] = await Promise.all([
    supabase.from('units').select('id, label').in('space_id', spaceIds),
    supabase
      .from('reviews')
      .select(
        'id, space_id, quietness, wifi_reliability, cleanliness, comfort, comment, created_at',
      )
      .in('space_id', spaceIds)
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(RECENT_REVIEWS_LIMIT),
  ])

  const labelById: Record<string, string> = {}
  for (const row of unitsResult.data ?? []) labelById[row.id] = row.label

  const attentionInput: AttentionSpaceInput[] = spaces.map((space) => ({
    id: space.id,
    name: space.name,
    status: space.status,
    opensAt: space.opens_at,
    closesAt: space.closes_at,
    units: (unitStatesBySpaceId[space.id] ?? []).map((row) => ({
      unitId: row.unit_id,
      label: labelById[row.unit_id] ?? 'A unit',
      seatState: row.seat_state,
      hostUpdatedAt: row.host_updated_at ?? null,
      waitWindowEndsAt: row.wait_window_ends_at ?? null,
    })),
  }))

  const spaceNameById = Object.fromEntries(spaces.map((s) => [s.id, s.name]))

  return {
    attention: buildAttentionItems(attentionInput, now),
    recentReviews: buildRecentReviews(
      (reviewsResult.data ?? []).map((row) => ({
        id: row.id,
        spaceId: row.space_id,
        quietness: row.quietness,
        wifiReliability: row.wifi_reliability,
        cleanliness: row.cleanliness,
        comfort: row.comfort,
        comment: row.comment,
        createdAt: row.created_at,
      })),
      spaceNameById,
    ),
    loaded: !unitsResult.error && !reviewsResult.error,
  }
}
