import { getPaymentRecords, type AdminPaymentRecordItem } from '@/lib/data/admin'
import type { Database } from '@/lib/supabase/database.types'
import type { PriceTier } from '@/lib/validation/search'
import type { createClient } from '@/lib/supabase/server'

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>
type SpaceStatus = Database['public']['Enums']['space_status']
type UserRole = Database['public']['Enums']['user_role']
type ReviewStatus = Database['public']['Enums']['review_status']

export type PendingSubmissionType = 'new' | 'edited' | 'resubmitted'

export interface DailySignupPoint {
  dateKey: string
  label: string
  seekers: number
  hosts: number
  total: number
}

export interface RecentAuditEvent {
  id: string
  spaceId: string
  spaceName: string
  fromStatus: SpaceStatus | null
  toStatus: SpaceStatus | null
  actorName: string
  reason: string | null
  changedFields: string[]
  createdAt: string
}

export interface PendingQueuePreview {
  id: string
  name: string
  hostName: string
  submissionType: PendingSubmissionType
  changedFields: string[]
  previousReason: string | null
  statusChangedAt: string
}

export interface AdminPlatformAnalytics {
  generatedAt: string
  users: {
    total: number
    seekers: number
    hosts: number
    admins: number
    seekerSharePct: number
    hostSharePct: number
    adminSharePct: number
    hostToSeekerRatioLabel: string
    recentSignups: DailySignupPoint[]
  }
  spaces: {
    total: number
    verified: number
    pending: number
    rejected: number
    takenDown: number
    verificationRatePct: number
    priceTiers: Record<PriceTier, number>
    oldestPendingAt: string | null
    pendingBreakdown: {
      newSubmissions: number
      hostRevisions: number
      resubmissions: number
    }
    pendingPreview: PendingQueuePreview[]
  }
  inventory: {
    totalUnits: number
    availableUnits: number
    reservedUnits: number
    occupiedUnits: number
    utilizationPct: number
  }
  payments: {
    totalRecords: number
    hasMoreRecords: boolean
    paidCount: number
    forfeitedCount: number
    refundedCount: number
    refundableCount: number
    grossPesoTotal: number
    paidPeso: number
    forfeitedPeso: number
    refundedPeso: number
    reservationOutcomes: {
      completed: number
      inProgress: number
      noShow: number
      cancelled: number
    }
  }
  moderation: {
    totalReviews: number
    visibleReviews: number
    hiddenReviews: number
    removedReviews: number
    averageRating: number | null
    categoryAverages: {
      quietness: number | null
      wifiReliability: number | null
      cleanliness: number | null
      comfort: number | null
    }
    openReports: number
  }
  recentEvents: RecentAuditEvent[]
}

export interface RawProfileMetricRow {
  role: UserRole
  created_at: string
}

export interface RawSpaceMetricRow {
  id?: string
  name?: string
  status: SpaceStatus
  price_tier: PriceTier
  status_changed_at?: string
  status_reason?: string | null
  profiles?: { full_name: string | null } | null
}

export interface RawReviewMetricRow {
  status: ReviewStatus
  quietness: number
  wifi_reliability: number
  cleanliness: number
  comfort: number
}

export interface RawUnitMetricRow {
  host_state: string
}

export interface RawSpaceEventMetricRow {
  id: string
  space_id: string
  from_status: SpaceStatus | null
  to_status: SpaceStatus | null
  reason?: string | null
  old_name?: string | null
  new_name?: string | null
  old_address?: string | null
  new_address?: string | null
  old_latitude?: number | null
  new_latitude?: number | null
  old_longitude?: number | null
  new_longitude?: number | null
  created_at: string
  spaces?: { name: string } | null
  profiles?: { full_name: string | null } | null
}

function manilaDateKey(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso.slice(0, 10)
  }
}

function shortDateLabel(dateKey: string): string {
  const parts = dateKey.split('-')
  if (parts.length !== 3) return dateKey
  const monthIdx = Number(parts[1]) - 1
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return `${months[monthIdx] ?? parts[1]} ${Number(parts[2])}`
}

function meanRounded(values: number[]): number | null {
  if (values.length === 0) return null
  return Number((values.reduce((sum, v) => sum + v, 0) / values.length).toFixed(1))
}

function extractChangedFields(ev: RawSpaceEventMetricRow): string[] {
  const fields: string[] = []
  if (
    ev.old_name !== undefined &&
    ev.new_name !== undefined &&
    ev.old_name !== ev.new_name
  ) {
    fields.push('Name')
  }
  if (
    ev.old_address !== undefined &&
    ev.new_address !== undefined &&
    ev.old_address !== ev.new_address
  ) {
    fields.push('Address')
  }
  if (
    (ev.old_latitude !== undefined &&
      ev.new_latitude !== undefined &&
      ev.old_latitude !== ev.new_latitude) ||
    (ev.old_longitude !== undefined &&
      ev.new_longitude !== undefined &&
      ev.old_longitude !== ev.new_longitude)
  ) {
    fields.push('Map pin')
  }
  return fields
}

function classifyPendingOrigin(
  latestEvent: RawSpaceEventMetricRow | undefined,
): PendingSubmissionType {
  if (!latestEvent) return 'new'
  if (latestEvent.from_status === 'verified') return 'edited'
  if (
    latestEvent.from_status === 'rejected' ||
    latestEvent.from_status === 'taken_down'
  ) {
    return 'resubmitted'
  }
  return 'new'
}

/**
 * Pure aggregator building complete Admin platform analytics across users,
 * spaces, pending revisions, live seat inventory, sandbox payments, review
 * moderation, and verification/revision history.
 */
export function buildAdminPlatformAnalytics(
  profiles: RawProfileMetricRow[],
  spaces: RawSpaceMetricRow[],
  paymentItems: AdminPaymentRecordItem[],
  hasMorePayments: boolean,
  reviews: RawReviewMetricRow[],
  openReportsCount: number,
  units: RawUnitMetricRow[] = [],
  events: RawSpaceEventMetricRow[] = [],
  generatedAt: string = new Date().toISOString(),
): AdminPlatformAnalytics {
  const seekers = profiles.filter((p) => p.role === 'seeker').length
  const hosts = profiles.filter((p) => p.role === 'host').length
  const admins = profiles.filter((p) => p.role === 'admin').length
  const totalUsers = profiles.length

  const pct = (value: number, total: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0

  const hostToSeekerRatioLabel =
    hosts > 0 && seekers > 0
      ? `1 : ${(seekers / hosts).toFixed(1)}`
      : hosts === 0
        ? `0 Hosts · ${seekers} Seekers`
        : `${hosts} Hosts · 0 Seekers`

  const dailyBuckets = new Map<
    string,
    { seekers: number; hosts: number; total: number }
  >()
  for (const p of profiles) {
    if (!p.created_at) continue
    const key = manilaDateKey(p.created_at)
    const entry = dailyBuckets.get(key) ?? { seekers: 0, hosts: 0, total: 0 }
    if (p.role === 'seeker') entry.seekers++
    else if (p.role === 'host') entry.hosts++
    entry.total++
    dailyBuckets.set(key, entry)
  }

  const recentSignups: DailySignupPoint[] = [...dailyBuckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([dateKey, counts]) => ({
      dateKey,
      label: shortDateLabel(dateKey),
      seekers: counts.seekers,
      hosts: counts.hosts,
      total: counts.total,
    }))

  const verified = spaces.filter((s) => s.status === 'verified').length
  const pendingSpaces = spaces.filter((s) => s.status === 'pending')
  const pending = pendingSpaces.length
  const rejected = spaces.filter((s) => s.status === 'rejected').length
  const takenDown = spaces.filter((s) => s.status === 'taken_down').length

  // Index newest event per space so pending spaces show whether they are new,
  // host-revised, or resubmitted, along with what fields changed.
  const latestEventBySpace = new Map<string, RawSpaceEventMetricRow>()
  for (const ev of events) {
    if (!latestEventBySpace.has(ev.space_id)) {
      latestEventBySpace.set(ev.space_id, ev)
    }
  }

  let newSubmissions = 0
  let hostRevisions = 0
  let resubmissions = 0

  for (const space of pendingSpaces) {
    const latest = space.id ? latestEventBySpace.get(space.id) : undefined
    const kind = classifyPendingOrigin(latest)
    if (kind === 'edited') hostRevisions++
    else if (kind === 'resubmitted') resubmissions++
    else newSubmissions++
  }

  const pendingWithTimestamps = pendingSpaces
    .filter(
      (
        s,
      ): s is Required<Pick<RawSpaceMetricRow, 'id' | 'name' | 'status_changed_at'>> &
        RawSpaceMetricRow => Boolean(s.id && s.name && s.status_changed_at),
    )
    .sort((a, b) => Date.parse(a.status_changed_at) - Date.parse(b.status_changed_at))

  const oldestPendingAt = pendingWithTimestamps[0]?.status_changed_at ?? null
  const pendingPreview: PendingQueuePreview[] = pendingWithTimestamps
    .slice(0, 6)
    .map((s) => {
      const latest = latestEventBySpace.get(s.id)
      return {
        id: s.id,
        name: s.name,
        hostName: s.profiles?.full_name?.trim() || 'Unnamed Host',
        submissionType: classifyPendingOrigin(latest),
        changedFields: latest ? extractChangedFields(latest) : [],
        previousReason: s.status_reason?.trim() || null,
        statusChangedAt: s.status_changed_at,
      }
    })

  const priceTiers: Record<PriceTier, number> = {
    free: 0,
    budget: 0,
    standard: 0,
    premium: 0,
  }
  for (const space of spaces) {
    if (space.status === 'verified' && space.price_tier in priceTiers) {
      priceTiers[space.price_tier]++
    }
  }

  const totalUnits = units.length
  const availableUnits = units.filter((u) => u.host_state === 'available').length
  const reservedUnits = units.filter((u) => u.host_state === 'reserved').length
  const occupiedUnits = units.filter((u) => u.host_state === 'occupied').length
  const utilizationPct = pct(reservedUnits + occupiedUnits, totalUnits)

  let paidCount = 0
  let forfeitedCount = 0
  let refundedCount = 0
  let refundableCount = 0
  let paidPeso = 0
  let forfeitedPeso = 0
  let refundedPeso = 0
  let completedRes = 0
  let inProgressRes = 0
  let noShowRes = 0
  let cancelledRes = 0

  for (const p of paymentItems) {
    if (p.paymentStatus === 'paid') {
      paidCount++
      paidPeso += p.feeAmount
    } else if (p.paymentStatus === 'forfeited') {
      forfeitedCount++
      forfeitedPeso += p.feeAmount
    } else if (p.paymentStatus === 'refunded') {
      refundedCount++
      refundedPeso += p.feeAmount
    }
    if (p.refundable) refundableCount++

    if (p.reservationStatus === 'completed') completedRes++
    else if (
      p.reservationStatus === 'occupied' ||
      p.reservationStatus === 'reserved' ||
      p.reservationStatus === 'pending_payment'
    ) {
      inProgressRes++
    } else if (p.reservationStatus === 'no_show' || p.reservationStatus === 'expired') {
      noShowRes++
    } else if (p.reservationStatus === 'cancelled') cancelledRes++
  }

  const visibleReviews = reviews.filter((r) => r.status === 'visible')
  const hiddenReviews = reviews.filter((r) => r.status === 'hidden').length
  const removedReviews = reviews.filter((r) => r.status === 'removed').length
  const visibleScores = visibleReviews.map(
    (r) => (r.quietness + r.wifi_reliability + r.cleanliness + r.comfort) / 4,
  )
  const averageRating = meanRounded(visibleScores)

  const recentEvents: RecentAuditEvent[] = events.slice(0, 8).map((ev) => ({
    id: ev.id,
    spaceId: ev.space_id,
    spaceName: ev.spaces?.name?.trim() || 'Unknown Space',
    fromStatus: ev.from_status,
    toStatus: ev.to_status,
    actorName: ev.profiles?.full_name?.trim() || 'Deleted account',
    reason: ev.reason?.trim() || null,
    changedFields: extractChangedFields(ev),
    createdAt: ev.created_at,
  }))

  return {
    generatedAt,
    users: {
      total: totalUsers,
      seekers,
      hosts,
      admins,
      seekerSharePct: pct(seekers, totalUsers),
      hostSharePct: pct(hosts, totalUsers),
      adminSharePct: pct(admins, totalUsers),
      hostToSeekerRatioLabel,
      recentSignups,
    },
    spaces: {
      total: spaces.length,
      verified,
      pending,
      rejected,
      takenDown,
      verificationRatePct: pct(verified, spaces.length),
      priceTiers,
      oldestPendingAt,
      pendingBreakdown: {
        newSubmissions,
        hostRevisions,
        resubmissions,
      },
      pendingPreview,
    },
    inventory: {
      totalUnits,
      availableUnits,
      reservedUnits,
      occupiedUnits,
      utilizationPct,
    },
    payments: {
      totalRecords: paymentItems.length,
      hasMoreRecords: hasMorePayments,
      paidCount,
      forfeitedCount,
      refundedCount,
      refundableCount,
      grossPesoTotal: paidPeso + forfeitedPeso + refundedPeso,
      paidPeso,
      forfeitedPeso,
      refundedPeso,
      reservationOutcomes: {
        completed: completedRes,
        inProgress: inProgressRes,
        noShow: noShowRes,
        cancelled: cancelledRes,
      },
    },
    moderation: {
      totalReviews: reviews.length,
      visibleReviews: visibleReviews.length,
      hiddenReviews,
      removedReviews,
      averageRating,
      categoryAverages: {
        quietness: meanRounded(visibleReviews.map((r) => r.quietness)),
        wifiReliability: meanRounded(visibleReviews.map((r) => r.wifi_reliability)),
        cleanliness: meanRounded(visibleReviews.map((r) => r.cleanliness)),
        comfort: meanRounded(visibleReviews.map((r) => r.comfort)),
      },
      openReports: openReportsCount,
    },
    recentEvents,
  }
}

/**
 * Queries real Admin-accessible platform datasets across accounts, spaces,
 * pending revisions, seat inventory, sandbox reservation fees, review
 * moderation, and verification/revision events.
 */
export async function getAdminPlatformAnalytics(
  supabase: ServerSupabaseClient,
): Promise<AdminPlatformAnalytics> {
  const [
    profilesRes,
    spacesRes,
    paymentsRes,
    reviewsRes,
    openReportsRes,
    unitsRes,
    eventsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('role, created_at'),
    supabase
      .from('spaces')
      .select(
        'id, name, status, price_tier, status_changed_at, status_reason, profiles!spaces_host_id_fkey(full_name)',
      ),
    getPaymentRecords(supabase, { filter: 'all', shown: 100 }),
    supabase
      .from('reviews')
      .select('status, quietness, wifi_reliability, cleanliness, comfort'),
    supabase
      .from('review_reports')
      .select('id', { count: 'exact', head: true })
      .is('outcome', null),
    supabase.from('units').select('host_state'),
    supabase
      .from('space_events')
      .select(
        'id, space_id, from_status, to_status, reason, old_name, new_name, old_address, new_address, old_latitude, new_latitude, old_longitude, new_longitude, created_at, spaces(name), profiles!space_events_actor_id_fkey(full_name)',
      )
      .order('created_at', { ascending: false })
      .limit(30),
  ])

  return buildAdminPlatformAnalytics(
    (profilesRes.data ?? []) as RawProfileMetricRow[],
    (spacesRes.data ?? []) as unknown as RawSpaceMetricRow[],
    paymentsRes?.items ?? [],
    paymentsRes?.hasMore ?? false,
    (reviewsRes.data ?? []) as RawReviewMetricRow[],
    openReportsRes.count ?? 0,
    (unitsRes.data ?? []) as RawUnitMetricRow[],
    (eventsRes.data ?? []) as unknown as RawSpaceEventMetricRow[],
  )
}
