'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowUpRight,
  CreditCard,
  FileEdit,
  Flag,
  History,
  LineChart,
  PieChart,
  ShieldCheck,
  Star,
} from 'lucide-react'

import type {
  AdminPlatformAnalytics,
  PendingSubmissionType,
} from '@/lib/data/admin-analytics'
import { formatPeso } from '@/lib/reservations/format'
import { formatDateTime } from '@/lib/space/format'
import { cn } from '@/lib/utils'
import { AdminMotionStack, AdminMotionTile } from './admin-motion'
import { SPACE_STATUS_LABELS } from './space-events-list'

interface AdminAnalyticsOverviewProps {
  analytics: AdminPlatformAnalytics
}

const DONUT_RADIUS = 46
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

type DashboardTab = 'overview' | 'revisions' | 'quality'
type PrimaryAnalyticsView = 'composition' | 'trend'
type RoleSliceKey = 'seekers' | 'hosts' | 'admins'

const PRICE_TIER_LABELS = {
  free: 'Free (₱0)',
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
} as const

const SUBMISSION_TYPE_META: Record<
  PendingSubmissionType,
  { label: string; badgeClass: string }
> = {
  new: { label: 'New submission', badgeClass: 'wq-ad-badge-info' },
  edited: { label: 'Host revision', badgeClass: 'wq-ad-badge-pending' },
  resubmitted: { label: 'Resubmitted', badgeClass: 'wq-ad-badge-muted' },
}

function formatWaitDuration(fromIso: string, referenceIso: string): string {
  const diffMs = Math.max(0, Date.parse(referenceIso) - Date.parse(fromIso))
  const totalMinutes = Math.floor(diffMs / 60_000)
  if (totalMinutes < 1) return 'Just now'
  if (totalMinutes < 60) return `${totalMinutes}m ago`
  const totalHours = Math.floor(totalMinutes / 60)
  if (totalHours < 24) return `${totalHours}h ago`
  const totalDays = Math.floor(totalHours / 24)
  return `${totalDays}d ago`
}

/**
 * Calm, focused Administrator Dashboard (`/admin`, D-099):
 * - 3 priority queue cards at the top for immediate triage
 * - 3 clean tabs so every dataset stays one click away without wall-of-cards overload:
 *   1. Overview (Accounts & Daily Sign-ups + Reservation Fee Breakdown)
 *   2. Revisions & Activity (Pending Spaces/Host Revisions + Recent Verification Log)
 *   3. Space Quality & Supply (Seeker Ratings, Price Tiers, Listing Status)
 */
export function AdminAnalyticsOverview({ analytics }: AdminAnalyticsOverviewProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview')
  const [primaryView, setPrimaryView] = useState<PrimaryAnalyticsView>('composition')
  const [hoveredRole, setHoveredRole] = useState<RoleSliceKey | null>(null)
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null)

  const { users, spaces, payments, moderation, recentEvents } = analytics

  const totalAccounts = Math.max(users.total, 1)
  const seekerArc = (users.seekers / totalAccounts) * DONUT_CIRCUMFERENCE
  const hostArc = (users.hosts / totalAccounts) * DONUT_CIRCUMFERENCE
  const adminArc = (users.admins / totalAccounts) * DONUT_CIRCUMFERENCE

  const maxDailyTotal = Math.max(
    1,
    ...users.recentSignups.map((point) =>
      Math.max(point.seekers, point.hosts, point.total),
    ),
  )

  const hoveredPoint =
    users.recentSignups.find((p) => p.dateKey === hoveredDayKey) ?? null

  const roleSlices: Array<{
    key: RoleSliceKey
    label: string
    count: number
    pct: number
    arc: number
    offset: number
    stroke: string
    dotClass: string
    description: string
  }> = [
    {
      key: 'seekers',
      label: 'Seekers',
      count: users.seekers,
      pct: users.seekerSharePct,
      arc: seekerArc,
      offset: 0,
      stroke: '#215c3f',
      dotClass: 'bg-[#215c3f]',
      description: 'Searching Spaces and reserving seats on the map.',
    },
    {
      key: 'hosts',
      label: 'Hosts',
      count: users.hosts,
      pct: users.hostSharePct,
      arc: hostArc,
      offset: -seekerArc,
      stroke: '#b79248',
      dotClass: 'bg-[#b79248]',
      description: 'Managing Spaces, seat maps, and Seeker check-ins.',
    },
    {
      key: 'admins',
      label: 'Administrators',
      count: users.admins,
      pct: users.adminSharePct,
      arc: adminArc,
      offset: -(seekerArc + hostArc),
      stroke: '#102b20',
      dotClass: 'bg-[#102b20]',
      description: 'Verifying Spaces, moderating reviews, and issuing refunds.',
    },
  ]

  const activeRoleSlice = roleSlices.find((r) => r.key === hoveredRole) ?? null
  const totalSpacesSafe = Math.max(spaces.total, 1)
  const verifiedSpacesSafe = Math.max(spaces.verified, 1)
  const paymentSumSafe = Math.max(payments.totalRecords, 1)

  const triageItems = [
    {
      id: 'triage-verification',
      category: 'Space Verification',
      label: 'Spaces waiting for approval',
      count: spaces.pending,
      meta:
        spaces.pending > 0
          ? `${spaces.pendingBreakdown.newSubmissions} new · ${spaces.pendingBreakdown.hostRevisions} revised · ${spaces.pendingBreakdown.resubmissions} resubmitted`
          : `${spaces.verified} live on the map`,
      href: '/admin/verification?tab=pending',
      icon: ShieldCheck,
      urgent: spaces.pending > 0,
    },
    {
      id: 'triage-moderation',
      category: 'Review Moderation',
      label: 'Reported reviews to check',
      count: moderation.openReports,
      meta: `${moderation.visibleReviews} visible · ${moderation.hiddenReviews} hidden`,
      href: '/admin/moderation?list=reported',
      icon: Flag,
      urgent: moderation.openReports > 0,
    },
    {
      id: 'triage-refunds',
      category: 'Payments & Refunds',
      label: 'Holds eligible for refund',
      count: payments.refundableCount,
      meta: `${formatPeso(payments.grossPesoTotal)} total fees recorded`,
      href: '/admin/payments?status=refundable',
      icon: CreditCard,
      urgent: payments.refundableCount > 0,
    },
  ]

  const ledgerRows = [
    {
      label: 'Paid (Active / Done)',
      count: payments.paidCount,
      amount: payments.paidPeso,
      pct: Math.round((payments.paidCount / paymentSumSafe) * 100),
      dotClass: 'bg-[#215c3f]',
    },
    {
      label: 'Forfeited (No-show)',
      count: payments.forfeitedCount,
      amount: payments.forfeitedPeso,
      pct: Math.round((payments.forfeitedCount / paymentSumSafe) * 100),
      dotClass: 'bg-[#b79248]',
    },
    {
      label: 'Refunded',
      count: payments.refundedCount,
      amount: payments.refundedPeso,
      pct: Math.round((payments.refundedCount / paymentSumSafe) * 100),
      dotClass: 'bg-[#4c7499]',
    },
  ]

  const reservationOutcomePills = [
    {
      label: 'Completed',
      count: payments.reservationOutcomes.completed,
      className: 'wq-ad-badge-ok',
    },
    {
      label: 'In progress',
      count: payments.reservationOutcomes.inProgress,
      className: 'wq-ad-badge-info',
    },
    {
      label: 'No-shows',
      count: payments.reservationOutcomes.noShow,
      className: 'wq-ad-badge-pending',
    },
    {
      label: 'Cancelled',
      count: payments.reservationOutcomes.cancelled,
      className: 'wq-ad-badge-muted',
    },
  ]

  const priceTierRows = (
    Object.keys(PRICE_TIER_LABELS) as Array<keyof typeof PRICE_TIER_LABELS>
  ).map((tier) => {
    const count = spaces.priceTiers[tier] ?? 0
    return {
      tier,
      label: PRICE_TIER_LABELS[tier],
      count,
      pct: spaces.verified > 0 ? Math.round((count / verifiedSpacesSafe) * 100) : 0,
    }
  })

  const spaceSegments = [
    {
      label: 'Verified',
      count: spaces.verified,
      pct: Math.round((spaces.verified / totalSpacesSafe) * 100),
      barClass: 'bg-[#215c3f]',
      pillClass: 'border-[#215c3f]/25 bg-[#e3efd6]/75 text-[#173c2d]',
    },
    {
      label: 'Pending',
      count: spaces.pending,
      pct: Math.round((spaces.pending / totalSpacesSafe) * 100),
      barClass: 'bg-[#b79248]',
      pillClass: 'border-[#b79248]/35 bg-[#faf3de]/85 text-[#45360b]',
    },
    {
      label: 'Rejected / Down',
      count: spaces.rejected + spaces.takenDown,
      pct: Math.round(((spaces.rejected + spaces.takenDown) / totalSpacesSafe) * 100),
      barClass: 'bg-[#ad2929]',
      pillClass: 'border-[rgba(173,41,41,0.35)] bg-[#fdf3f2] text-[#7a1a12]',
    },
  ]

  const ratingAxes = [
    { label: 'Quietness', value: moderation.categoryAverages.quietness },
    { label: 'Wi-Fi Reliability', value: moderation.categoryAverages.wifiReliability },
    { label: 'Cleanliness', value: moderation.categoryAverages.cleanliness },
    { label: 'Comfort', value: moderation.categoryAverages.comfort },
  ]

  const tabs: Array<{ id: DashboardTab; label: string; badge?: number }> = [
    { id: 'overview', label: 'Overview' },
    {
      id: 'revisions',
      label: 'Revisions & Activity',
      badge: spaces.pending > 0 ? spaces.pending : undefined,
    },
    { id: 'quality', label: 'Space Quality & Supply' },
  ]

  return (
    <AdminMotionStack className="space-y-6">
      {/* Unified Single Horizontal Queue Rail */}
      <AdminMotionTile>
        <section
          aria-label="Items needing review"
          className="overflow-hidden rounded-[16px] border border-[rgba(23,60,45,0.13)] bg-[#ffffff] shadow-[0_1px_2px_rgba(23,60,45,0.04)]"
        >
          <div className="grid grid-cols-1 divide-y divide-[rgba(23,60,45,0.1)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {triageItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="group flex min-h-[48px] min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 transition-colors duration-150 hover:bg-[#f8f9f3]"
                >
                  <div className="min-w-0 flex-[1_1_9rem] space-y-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'size-2 shrink-0 rounded-full',
                          item.urgent ? 'bg-[#b79248]' : 'bg-[#215c3f]',
                        )}
                      />
                      <Icon
                        className="size-3.5 shrink-0 text-[#3c4d41]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 text-xs font-semibold wrap-anywhere text-[#173c2d]">
                        {item.label}
                      </span>
                    </div>
                    <p className="pl-4 text-xs wrap-anywhere text-[#3c4d41]">
                      {item.meta}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-heading text-2xl font-semibold text-[#173c2d] tabular-nums">
                      {item.count}
                    </span>
                    <ArrowUpRight
                      className="size-4 text-[#215c3f]/65 transition-all duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      </AdminMotionTile>

      {/* Focused View Switcher — Keeps One Clean Section Visible at a Time */}
      <section aria-label="Dashboard views" className="space-y-5">
        <div
          role="group"
          aria-label="Administrator dashboard sections"
          className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-[14px] border border-[rgba(23,60,45,0.13)] bg-[#ffffff] p-1"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex min-h-[48px] max-w-full items-center gap-2 rounded-[10px] px-4 py-2 text-left text-xs font-semibold wrap-anywhere transition-colors',
                  isActive
                    ? 'bg-[#215c3f] text-[#f8f9f3]'
                    : 'text-[#3c4d41] hover:bg-[#eff4e8] hover:text-[#173c2d]',
                )}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined ? (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums',
                      isActive
                        ? 'bg-white/20 text-[#f8f9f3]'
                        : 'bg-[#faf3de] text-[#45360b]',
                    )}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>

        {/* TAB 1: OVERVIEW (Accounts & Fees — Calm 2-Column Layout) */}
        {activeTab === 'overview' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left (7 cols): Account Breakdown & Daily Sign-ups */}
            <article className="wq-ad-card flex min-w-0 flex-col justify-between space-y-5 p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,60,45,0.12)] pb-4">
                <div className="min-w-0">
                  <h2 className="font-heading text-lg font-semibold text-[#173c2d]">
                    {primaryView === 'composition'
                      ? 'Account Breakdown'
                      : 'Daily Sign-ups'}
                  </h2>
                  <p className="text-xs text-[#3c4d41]">
                    {primaryView === 'composition'
                      ? `${users.total} total accounts · Host to Seeker ratio ${users.hostToSeekerRatioLabel}`
                      : 'New Seeker and Host sign-ups by day'}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Analytics chart view"
                  className="inline-flex max-w-full flex-wrap rounded-[12px] border border-[rgba(23,60,45,0.13)] bg-[#eff4e8] p-1"
                >
                  <button
                    type="button"
                    onClick={() => setPrimaryView('composition')}
                    aria-pressed={primaryView === 'composition'}
                    data-testid="view-mode-composition"
                    className={cn(
                      'inline-flex min-h-[48px] min-w-[48px] items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-semibold transition-colors',
                      primaryView === 'composition'
                        ? 'bg-[#215c3f] text-[#f8f9f3]'
                        : 'text-[#3c4d41] hover:text-[#173c2d]',
                    )}
                  >
                    <PieChart className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Circle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimaryView('trend')}
                    aria-pressed={primaryView === 'trend'}
                    data-testid="view-mode-trend"
                    className={cn(
                      'inline-flex min-h-[48px] min-w-[48px] items-center gap-1.5 rounded-[8px] px-3.5 text-xs font-semibold transition-colors',
                      primaryView === 'trend'
                        ? 'bg-[#215c3f] text-[#f8f9f3]'
                        : 'text-[#3c4d41] hover:text-[#173c2d]',
                    )}
                  >
                    <LineChart className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Line Graph</span>
                  </button>
                </div>
              </div>

              {primaryView === 'composition' ? (
                <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                  <div className="flex justify-center sm:col-span-5">
                    <div className="relative aspect-square w-44 max-w-full shrink-0">
                      <svg
                        viewBox="0 0 120 120"
                        role="img"
                        aria-label={`Account split: ${users.seekers} Seekers (${users.seekerSharePct}%), ${users.hosts} Hosts (${users.hostSharePct}%), ${users.admins} Administrators (${users.adminSharePct}%)`}
                        className="size-full -rotate-90 overflow-visible"
                        onMouseLeave={() => setHoveredRole(null)}
                      >
                        <circle
                          cx="60"
                          cy="60"
                          r={DONUT_RADIUS}
                          fill="none"
                          stroke="#e5eddc"
                          strokeWidth="16"
                        />
                        {roleSlices.map((slice) => {
                          if (slice.count <= 0) return null
                          const isHovered = hoveredRole === slice.key
                          const isDimmed = hoveredRole !== null && !isHovered
                          return (
                            <circle
                              key={slice.key}
                              cx="60"
                              cy="60"
                              r={DONUT_RADIUS}
                              fill="none"
                              stroke={slice.stroke}
                              strokeWidth={isHovered ? 20 : 16}
                              strokeOpacity={isDimmed ? 0.35 : 1}
                              strokeDasharray={`${slice.arc} ${DONUT_CIRCUMFERENCE}`}
                              strokeDashoffset={slice.offset}
                              className="cursor-pointer transition-all duration-200"
                              onMouseEnter={() => setHoveredRole(slice.key)}
                            />
                          )
                        })}
                      </svg>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-heading text-3xl font-semibold text-[#173c2d] tabular-nums">
                          {activeRoleSlice ? activeRoleSlice.count : users.total}
                        </span>
                        <span className="text-[11px] font-semibold text-[#3c4d41]">
                          {activeRoleSlice ? activeRoleSlice.label : 'Total Users'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-2.5 sm:col-span-7">
                    {roleSlices.map((slice) => {
                      const isHovered = hoveredRole === slice.key
                      return (
                        <li key={slice.key}>
                          <button
                            type="button"
                            onMouseEnter={() => setHoveredRole(slice.key)}
                            onMouseLeave={() => setHoveredRole(null)}
                            onFocus={() => setHoveredRole(slice.key)}
                            onBlur={() => setHoveredRole(null)}
                            onClick={() =>
                              setHoveredRole((prev) =>
                                prev === slice.key ? null : slice.key,
                              )
                            }
                            aria-pressed={isHovered}
                            className={cn(
                              'w-full rounded-[14px] border p-3.5 text-left transition-colors',
                              isHovered
                                ? 'border-[#215c3f]/50 bg-[#eff4e8]'
                                : 'border-[rgba(23,60,45,0.12)] bg-[#f8f9f3]/80 hover:border-[#215c3f]/35',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                              <span className="flex items-center gap-2 text-[#173c2d]">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'size-2.5 shrink-0 rounded-xs',
                                    slice.dotClass,
                                  )}
                                />
                                {slice.label}
                              </span>
                              <span className="font-mono text-[#173c2d] tabular-nums">
                                {slice.count} ({slice.pct}%)
                              </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e5eddc]">
                              <div
                                className={cn('h-full rounded-full', slice.dotClass)}
                                style={{ width: `${slice.pct}%` }}
                              />
                            </div>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ) : (
                <div className="space-y-3">
                  <div
                    data-testid="chart-hover-tooltip"
                    className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#215c3f]/20 bg-[#eff4e8] px-4 py-2 text-xs"
                  >
                    {hoveredPoint ? (
                      <>
                        <span className="font-semibold text-[#173c2d]">
                          {hoveredPoint.label} ({hoveredPoint.dateKey})
                        </span>
                        <span className="font-mono font-semibold text-[#173c2d] tabular-nums">
                          {hoveredPoint.seekers} Seekers · {hoveredPoint.hosts} Hosts ·{' '}
                          <span className="text-[#215c3f]">
                            {hoveredPoint.total} total
                          </span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[#3c4d41]">
                          Hover a point to see daily sign-ups.
                        </span>
                        <span className="flex items-center gap-3 font-semibold text-[#3c4d41]">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-[#215c3f]"
                            />
                            Seekers
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-[#b79248]"
                            />
                            Hosts
                          </span>
                        </span>
                      </>
                    )}
                  </div>

                  {users.recentSignups.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[rgba(23,60,45,0.2)] bg-[#f8f9f3] p-8 text-center text-xs text-[#3c4d41]">
                      No account sign-ups recorded yet.
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-[rgba(23,60,45,0.12)] bg-[#f8f9f3] p-4">
                      <svg
                        viewBox="0 0 280 132"
                        role="img"
                        aria-label="Line graph showing Seeker and Host signups per day"
                        className="h-52 w-full overflow-visible"
                        onMouseLeave={() => setHoveredDayKey(null)}
                      >
                        <defs>
                          <linearGradient
                            id="admin-seeker-area"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#215c3f" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#215c3f" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <line
                          x1="12"
                          y1="98"
                          x2="268"
                          y2="98"
                          stroke="rgba(23,60,45,0.16)"
                          strokeWidth="1"
                        />
                        <line
                          x1="12"
                          y1="56"
                          x2="268"
                          y2="56"
                          stroke="rgba(23,60,45,0.12)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <line
                          x1="12"
                          y1="16"
                          x2="268"
                          y2="16"
                          stroke="rgba(23,60,45,0.12)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        {(() => {
                          const count = users.recentSignups.length
                          const padX = 24
                          const plotW = 280 - padX * 2
                          const pts = users.recentSignups.map((point, index) => {
                            const x =
                              count === 1
                                ? 140
                                : padX + (index / Math.max(count - 1, 1)) * plotW
                            const ySeeker = 98 - (point.seekers / maxDailyTotal) * 76
                            const yHost = 98 - (point.hosts / maxDailyTotal) * 76
                            return { ...point, x, ySeeker, yHost }
                          })
                          const seekerLine = pts
                            .map((p) => `${p.x},${p.ySeeker}`)
                            .join(' ')
                          const hostLine = pts.map((p) => `${p.x},${p.yHost}`).join(' ')
                          const firstPt = pts[0]
                          const lastPt = pts[pts.length - 1]
                          const seekerArea =
                            firstPt && lastPt
                              ? `M ${firstPt.x},98 L ${pts
                                  .map((p) => `${p.x},${p.ySeeker}`)
                                  .join(' L ')} L ${lastPt.x},98 Z`
                              : ''

                          return (
                            <>
                              <path d={seekerArea} fill="url(#admin-seeker-area)" />
                              {pts.length > 1 && (
                                <>
                                  <polyline
                                    fill="none"
                                    stroke="#b79248"
                                    strokeWidth="2.4"
                                    strokeDasharray="4 3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    points={hostLine}
                                  />
                                  <polyline
                                    fill="none"
                                    stroke="#215c3f"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    points={seekerLine}
                                  />
                                </>
                              )}
                              {pts.map((p) => {
                                const isActive = hoveredDayKey === p.dateKey
                                return (
                                  <g
                                    key={p.dateKey}
                                    className="cursor-pointer"
                                    onMouseEnter={() => setHoveredDayKey(p.dateKey)}
                                  >
                                    <rect
                                      x={p.x - 16}
                                      y={8}
                                      width={32}
                                      height={112}
                                      fill="transparent"
                                    />
                                    {isActive && (
                                      <line
                                        x1={p.x}
                                        y1={14}
                                        x2={p.x}
                                        y2={98}
                                        stroke="#215c3f"
                                        strokeOpacity="0.35"
                                        strokeDasharray="2 2"
                                      />
                                    )}
                                    <circle
                                      cx={p.x}
                                      cy={p.yHost}
                                      r={isActive ? 5 : 3.5}
                                      fill="#e7cb83"
                                      stroke="#b79248"
                                      strokeWidth="1.8"
                                    />
                                    <circle
                                      cx={p.x}
                                      cy={p.ySeeker}
                                      r={isActive ? 5.5 : 4}
                                      fill="#215c3f"
                                      stroke="#ffffff"
                                      strokeWidth="1.5"
                                    />
                                    {p.seekers > 0 && (
                                      <text
                                        x={p.x}
                                        y={Math.max(11, p.ySeeker - 7)}
                                        textAnchor="middle"
                                        fontSize="9"
                                        fontWeight="700"
                                        fill="#173c2d"
                                      >
                                        {p.seekers}
                                      </text>
                                    )}
                                    <text
                                      x={p.x}
                                      y="116"
                                      textAnchor="middle"
                                      fontSize="9"
                                      fontWeight={isActive ? '700' : '600'}
                                      fill={isActive ? '#173c2d' : '#3c4d41'}
                                    >
                                      {p.label}
                                    </text>
                                  </g>
                                )
                              })}
                            </>
                          )
                        })()}
                      </svg>
                    </div>
                  )}
                </div>
              )}
            </article>

            {/* Right (5 cols): Reservation Fees & Hold Outcomes */}
            <article className="wq-ad-card flex flex-col justify-between space-y-5 p-5 sm:p-6 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,60,45,0.12)] pb-4">
                <div className="min-w-0">
                  <h2 className="font-heading text-lg font-semibold text-[#173c2d]">
                    Reservation Fees
                  </h2>
                  <p className="text-xs text-[#3c4d41]">
                    {formatPeso(payments.grossPesoTotal)} across {payments.totalRecords}
                    {payments.hasMoreRecords ? '+' : ''} holds
                  </p>
                </div>
                <Link
                  href="/admin/payments"
                  className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-[10px] px-2.5 text-xs font-semibold whitespace-nowrap text-[#215c3f] hover:bg-[#eff4e8]"
                >
                  <span>View all</span>
                  <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>

              <div className="space-y-3">
                <div
                  role="img"
                  aria-label="Fee status proportions"
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#e5eddc]"
                >
                  <div
                    className="bg-[#215c3f]"
                    style={{
                      width: `${Math.round((payments.paidCount / paymentSumSafe) * 100)}%`,
                    }}
                  />
                  <div
                    className="bg-[#b79248]"
                    style={{
                      width: `${Math.round((payments.forfeitedCount / paymentSumSafe) * 100)}%`,
                    }}
                  />
                  <div
                    className="bg-[#4c7499]"
                    style={{
                      width: `${Math.round((payments.refundedCount / paymentSumSafe) * 100)}%`,
                    }}
                  />
                </div>

                <div className="overflow-x-auto rounded-[12px] border border-[rgba(23,60,45,0.12)]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] text-[11px] font-semibold text-[#3c4d41]">
                      <tr>
                        <th className="px-2.5 py-2">Status</th>
                        <th className="px-2.5 py-2 text-right">Records</th>
                        <th className="px-2.5 py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(23,60,45,0.08)] bg-[#ffffff]">
                      {ledgerRows.map((row) => (
                        <tr key={row.label}>
                          <td className="px-2.5 py-2 font-medium whitespace-nowrap text-[#173c2d]">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'size-2 shrink-0 rounded-full',
                                  row.dotClass,
                                )}
                              />
                              <span>{row.label}</span>
                            </span>
                          </td>
                          <td className="px-2.5 py-2 text-right font-mono whitespace-nowrap text-[#3c4d41] tabular-nums">
                            {row.count} ({row.pct}%)
                          </td>
                          <td className="px-2.5 py-2 text-right font-mono font-semibold whitespace-nowrap text-[#173c2d] tabular-nums">
                            {formatPeso(row.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[rgba(23,60,45,0.12)] pt-4">
                <p className="text-xs font-semibold text-[#173c2d]">
                  How Paid Holds Ended
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {reservationOutcomePills.map((pill) => (
                    <div
                      key={pill.label}
                      className={cn(
                        'flex items-center justify-between rounded-[10px] px-3 py-2 text-xs',
                        pill.className,
                      )}
                    >
                      <span className="font-medium">{pill.label}</span>
                      <span className="font-mono font-bold tabular-nums">
                        {pill.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </div>
        ) : null}

        {/* TAB 2: REVISIONS & ACTIVITY */}
        {activeTab === 'revisions' ? (
          <div className="space-y-5">
            {/* Pending Spaces & Host Revisions */}
            <article className="wq-ad-card space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,60,45,0.12)] pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#faf3de] text-[#45360b] ring-1 ring-[#b79248]/30">
                    <FileEdit aria-hidden="true" className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-semibold text-[#173c2d]">
                      Waiting for Approval &amp; Host Revisions
                    </h2>
                    <p className="text-xs text-[#3c4d41]">
                      New listings, edited Spaces from Hosts, and resubmissions
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="wq-ad-badge-info shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap tabular-nums">
                    {spaces.pendingBreakdown.newSubmissions} new
                  </span>
                  <span className="wq-ad-badge-pending shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap tabular-nums">
                    {spaces.pendingBreakdown.hostRevisions} host revisions
                  </span>
                  <span className="wq-ad-badge-muted shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap tabular-nums">
                    {spaces.pendingBreakdown.resubmissions} resubmitted
                  </span>
                  <Link
                    href="/admin/verification?tab=pending"
                    className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-[10px] bg-[#215c3f] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#f8f9f3] transition-colors hover:bg-[#184730]"
                  >
                    <span>Review queue</span>
                    <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {spaces.pendingPreview.length === 0 ? (
                <div className="rounded-[14px] border border-dashed border-[rgba(23,60,45,0.18)] bg-[#f8f9f3] px-5 py-6 text-center text-sm text-[#3c4d41]">
                  No Spaces or Host revisions are waiting right now.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-[12px] border border-[rgba(23,60,45,0.12)]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] text-[11px] font-semibold text-[#3c4d41]">
                      <tr>
                        <th className="px-3.5 py-2.5">Space &amp; Host</th>
                        <th className="px-3.5 py-2.5">Type</th>
                        <th className="px-3.5 py-2.5">What changed / Notes</th>
                        <th className="px-3.5 py-2.5 text-right">Waiting since</th>
                        <th className="px-3.5 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(23,60,45,0.08)] bg-[#ffffff]">
                      {spaces.pendingPreview.map((item) => {
                        const typeMeta = SUBMISSION_TYPE_META[item.submissionType]
                        return (
                          <tr key={item.id} className="hover:bg-[#f8f9f3]/70">
                            <td className="px-3.5 py-3">
                              <p className="font-semibold text-[#173c2d]">{item.name}</p>
                              <p className="text-[11px] text-[#3c4d41]">
                                Host: {item.hostName}
                              </p>
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                                  typeMeta.badgeClass,
                                )}
                              >
                                {typeMeta.label}
                              </span>
                            </td>
                            <td className="max-w-xs px-3.5 py-3 text-[#3c4d41]">
                              {item.changedFields.length > 0 ? (
                                <span className="font-medium text-[#173c2d]">
                                  Revised: {item.changedFields.join(', ')}
                                </span>
                              ) : item.previousReason ? (
                                <span className="line-clamp-1">
                                  Previous note: {item.previousReason}
                                </span>
                              ) : (
                                <span>Initial listing review</span>
                              )}
                            </td>
                            <td className="px-3.5 py-3 text-right whitespace-nowrap tabular-nums">
                              <span className="wq-ad-badge-pending inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
                                {formatWaitDuration(
                                  item.statusChangedAt,
                                  analytics.generatedAt,
                                )}
                              </span>
                              <p className="mt-1 font-mono text-[11px] text-[#3c4d41]">
                                <time dateTime={item.statusChangedAt}>
                                  {formatDateTime(item.statusChangedAt)}
                                </time>
                              </p>
                            </td>
                            <td className="px-3.5 py-3 text-right whitespace-nowrap">
                              <Link
                                href="/admin/verification?tab=pending"
                                className="inline-flex items-center gap-1 font-semibold text-[#215c3f] hover:underline"
                              >
                                <span>Inspect</span>
                                <ArrowUpRight className="size-3.5" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            {/* Recent Verification & Revision Activity */}
            <article className="wq-ad-card space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,60,45,0.12)] pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#f8f9f3] text-[#173c2d] ring-1 ring-[rgba(23,60,45,0.15)]">
                    <History aria-hidden="true" className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-semibold text-[#173c2d]">
                      Recent Verification &amp; Revision Activity
                    </h2>
                    <p className="text-xs text-[#3c4d41]">
                      Latest approvals, rejections, take-downs, and Host edits
                    </p>
                  </div>
                </div>
              </div>

              {recentEvents.length === 0 ? (
                <div className="rounded-[14px] border border-dashed border-[rgba(23,60,45,0.2)] bg-[#f8f9f3] p-8 text-center text-xs text-[#3c4d41]">
                  No Space approvals or Host revisions have been recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-[12px] border border-[rgba(23,60,45,0.12)]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] text-[11px] font-semibold text-[#3c4d41]">
                      <tr>
                        <th className="px-3.5 py-2.5">Space</th>
                        <th className="px-3.5 py-2.5">Change &amp; Revision Details</th>
                        <th className="px-3.5 py-2.5">Updated by</th>
                        <th className="px-3.5 py-2.5 text-right">When</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(23,60,45,0.08)] bg-[#ffffff]">
                      {recentEvents.map((ev) => {
                        const targetTab = ev.toStatus ?? 'pending'
                        const fromLabel = ev.fromStatus
                          ? SPACE_STATUS_LABELS[ev.fromStatus]
                          : 'New'
                        const toLabel = ev.toStatus
                          ? SPACE_STATUS_LABELS[ev.toStatus]
                          : 'Edited'
                        const badgeClass =
                          ev.toStatus === 'verified'
                            ? 'wq-ad-badge-ok'
                            : ev.toStatus === 'pending'
                              ? 'wq-ad-badge-pending'
                              : ev.toStatus === 'rejected' || ev.toStatus === 'taken_down'
                                ? 'wq-ad-badge-err'
                                : 'wq-ad-badge-muted'

                        return (
                          <tr key={ev.id} className="hover:bg-[#f8f9f3]/70">
                            <td className="px-3.5 py-2.5 font-semibold text-[#173c2d]">
                              <Link
                                href={`/admin/verification?tab=${targetTab}`}
                                className="hover:text-[#215c3f] hover:underline"
                              >
                                {ev.spaceName}
                              </Link>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <div className="space-y-1">
                                <span
                                  className={cn(
                                    'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap',
                                    badgeClass,
                                  )}
                                >
                                  {fromLabel} → {toLabel}
                                </span>
                                {ev.changedFields.length > 0 ? (
                                  <p className="text-[11px] text-[#3c4d41]">
                                    Revised: {ev.changedFields.join(', ')}
                                  </p>
                                ) : null}
                                {ev.reason ? (
                                  <p className="line-clamp-1 text-[11px] text-[#7a1a12]">
                                    Reason: {ev.reason}
                                  </p>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-3.5 py-2.5 text-[#3c4d41]">
                              {ev.actorName}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono text-[11px] whitespace-nowrap text-[#3c4d41] tabular-nums">
                              <time dateTime={ev.createdAt}>
                                {formatDateTime(ev.createdAt)}
                              </time>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          </div>
        ) : null}

        {/* TAB 3: SPACE QUALITY & SUPPLY */}
        {activeTab === 'quality' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left (6 cols): Community Ratings */}
            <article className="wq-ad-card space-y-5 p-5 sm:p-6 lg:col-span-6">
              <div className="flex items-start justify-between gap-3 border-b border-[rgba(23,60,45,0.12)] pb-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#faf3de] text-[#45360b] ring-1 ring-[#b79248]/30">
                    <Star aria-hidden="true" className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-semibold text-[#173c2d]">
                      Average Seeker Ratings
                    </h2>
                    <p className="text-xs text-[#3c4d41]">
                      Based on {moderation.visibleReviews} visible reviews
                    </p>
                  </div>
                </div>
                {moderation.averageRating !== null ? (
                  <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#102b20] px-3 py-1 font-mono text-xs font-bold whitespace-nowrap text-[#e7cb83] tabular-nums">
                    <Star
                      className="size-3.5 shrink-0 fill-[#e7cb83]"
                      aria-hidden="true"
                    />
                    <span>{moderation.averageRating.toFixed(1)} / 5.0</span>
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ratingAxes.map((axis) => {
                  const pct = axis.value ? Math.round((axis.value / 5) * 100) : 0
                  return (
                    <div
                      key={axis.label}
                      className="rounded-[12px] border border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] px-3.5 py-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#3c4d41]">{axis.label}</span>
                        <span className="font-mono font-bold text-[#173c2d] tabular-nums">
                          {axis.value !== null ? axis.value.toFixed(1) : '—'}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e5eddc]">
                        <div
                          className="h-full rounded-full bg-[#215c3f]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </article>

            {/* Right (6 cols): Space Supply & Price Tiers */}
            <article className="wq-ad-card space-y-5 p-5 sm:p-6 lg:col-span-6">
              <div className="flex items-center gap-3 border-b border-[rgba(23,60,45,0.12)] pb-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eff4e8] text-[#215c3f] ring-1 ring-[#215c3f]/20">
                  <Activity aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-heading text-lg font-semibold text-[#173c2d]">
                    Space Supply &amp; Price Tiers
                  </h2>
                  <p className="text-xs text-[#3c4d41]">
                    {spaces.total} total Spaces · {spaces.verified} live (
                    {spaces.verificationRatePct}%)
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {priceTierRows.map((row) => (
                  <div key={row.tier} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#173c2d]">{row.label}</span>
                      <span className="font-mono text-[#3c4d41] tabular-nums">
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e5eddc]">
                      <div
                        className="h-full rounded-full bg-[#215c3f]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 border-t border-[rgba(23,60,45,0.12)] pt-4">
                <div
                  role="img"
                  aria-label="Space verification proportions"
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#e5eddc]"
                >
                  {spaceSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className={cn('h-full transition-all', seg.barClass)}
                      style={{ width: `${seg.pct}%` }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {spaceSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className={cn(
                        'flex flex-col justify-between rounded-[12px] border px-2.5 py-2 text-xs',
                        seg.pillClass,
                      )}
                    >
                      <p className="font-semibold">{seg.label}</p>
                      <p className="mt-0.5 font-mono text-base font-bold tabular-nums">
                        {seg.count}{' '}
                        <span className="text-[10px] font-medium opacity-75">
                          ({seg.pct}%)
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </div>
        ) : null}
      </section>
    </AdminMotionStack>
  )
}
