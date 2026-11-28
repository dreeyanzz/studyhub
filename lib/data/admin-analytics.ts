import { getPaymentRecords, type AdminPaymentRecordItem } from '@/lib/data/admin'
import type { Database } from '@/lib/supabase/database.types'
import type { PriceTier } from '@/lib/validation/search'
import type { createClient } from '@/lib/supabase/server'

export type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>
type SpaceStatus = Database['public']['Enums']['space_status']
type UserRole = Database['public']['Enums']['user_role']
type ReviewStatus = Database['public']['Enums']['review_status']

export interface DailySignupPoint {
  dateKey: string
  label: string
  seekers: number
  hosts: number
  total: number
}

export interface AdminPlatformAnalytics {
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
    priceTiers: Record<PriceTier, number>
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
  }
  moderation: {
    totalReviews: number
    visibleReviews: number
    hiddenReviews: number
    removedReviews: number
    averageRating: number | null
    openReports: number
  }
}

export interface RawProfileMetricRow {
  role: UserRole
  created_at: string
}

export interface RawSpaceMetricRow {
  status: SpaceStatus
  price_tier: PriceTier
}

export interface RawReviewMetricRow {
  status: ReviewStatus
  quietness: number
  wifi_reliability: number
  cleanliness: number
  comfort: number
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

/**
 * Pure aggregator building complete Admin platform analytics across users,
 * spaces, sandbox payments, and review moderation. Keeps calculations unit-testable.
 */
export function buildAdminPlatformAnalytics(
  profiles: RawProfileMetricRow[],
  spaces: RawSpaceMetricRow[],
  paymentItems: AdminPaymentRecordItem[],
  hasMorePayments: boolean,
  reviews: RawReviewMetricRow[],
  openReportsCount: number,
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
  const pending = spaces.filter((s) => s.status === 'pending').length
  const rejected = spaces.filter((s) => s.status === 'rejected').length
  const takenDown = spaces.filter((s) => s.status === 'taken_down').length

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

  let paidCount = 0
  let forfeitedCount = 0
  let refundedCount = 0
  let refundableCount = 0
  let paidPeso = 0
  let forfeitedPeso = 0
  let refundedPeso = 0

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
  }

  const visibleReviews = reviews.filter((r) => r.status === 'visible')
  const hiddenReviews = reviews.filter((r) => r.status === 'hidden').length
  const removedReviews = reviews.filter((r) => r.status === 'removed').length
  const visibleScores = visibleReviews.map(
    (r) => (r.quietness + r.wifi_reliability + r.cleanliness + r.comfort) / 4,
  )
  const averageRating =
    visibleScores.length > 0
      ? Number(
          (
            visibleScores.reduce((sum, score) => sum + score, 0) / visibleScores.length
          ).toFixed(1),
        )
      : null

  return {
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
      priceTiers,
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
    },
    moderation: {
      totalReviews: reviews.length,
      visibleReviews: visibleReviews.length,
      hiddenReviews,
      removedReviews,
      averageRating,
      openReports: openReportsCount,
    },
  }
}

/**
 * Queries real Admin-accessible platform datasets across accounts, spaces,
 * sandbox reservation fees, and review moderation.
 */
export async function getAdminPlatformAnalytics(
  supabase: ServerSupabaseClient,
): Promise<AdminPlatformAnalytics> {
  const [profilesRes, spacesRes, paymentsRes, reviewsRes, openReportsRes] =
    await Promise.all([
      supabase.from('profiles').select('role, created_at'),
      supabase.from('spaces').select('status, price_tier'),
      getPaymentRecords(supabase, { filter: 'all', shown: 100 }),
      supabase
        .from('reviews')
        .select('status, quietness, wifi_reliability, cleanliness, comfort'),
      supabase
        .from('review_reports')
        .select('id', { count: 'exact', head: true })
        .is('outcome', null),
    ])

  return buildAdminPlatformAnalytics(
    (profilesRes.data ?? []) as RawProfileMetricRow[],
    (spacesRes.data ?? []) as RawSpaceMetricRow[],
    paymentsRes?.items ?? [],
    paymentsRes?.hasMore ?? false,
    (reviewsRes.data ?? []) as RawReviewMetricRow[],
    openReportsRes.count ?? 0,
  )
}
