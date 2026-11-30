'use client'

import { useState } from 'react'
import {
  Activity,
  Building2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  LineChart,
  MessageSquare,
  PieChart,
  ShieldCheck,
  Users,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { AdminPlatformAnalytics } from '@/lib/data/admin-analytics'
import { formatPeso } from '@/lib/reservations/format'
import { cn } from '@/lib/utils'

interface AdminAnalyticsOverviewProps {
  analytics: AdminPlatformAnalytics
}

const DONUT_RADIUS = 46
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

type PrimaryAnalyticsView = 'composition' | 'trend'
type RoleSliceKey = 'seekers' | 'hosts' | 'admins'

/**
 * Executive SVG analytics suite for Administrators (`/admin/dashboard`):
 * - 4 color-coded KPI cards that smoothly enlarge into a 2x2 view when details are hidden
 * - Focused single-chart panel: defaults to interactive Circle (Donut) Composition
 *   with hover explanations; switches cleanly to Onboarding Trend (Line Graph)
 * - Clean Operations Pipeline summary
 */
export function AdminAnalyticsOverview({ analytics }: AdminAnalyticsOverviewProps) {
  const [expanded, setExpanded] = useState(true)
  const [primaryView, setPrimaryView] = useState<PrimaryAnalyticsView>('composition')
  const [hoveredRole, setHoveredRole] = useState<RoleSliceKey | null>(null)
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null)

  const { users, spaces, payments, moderation } = analytics

  // Donut segments calculation
  const totalAccounts = Math.max(users.total, 1)
  const seekerArc = (users.seekers / totalAccounts) * DONUT_CIRCUMFERENCE
  const hostArc = (users.hosts / totalAccounts) * DONUT_CIRCUMFERENCE
  const adminArc = (users.admins / totalAccounts) * DONUT_CIRCUMFERENCE

  // Signup scaling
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
      stroke: 'var(--primary)',
      dotClass: 'bg-primary',
      description:
        'Students and remote workers searching Spaces and reserving seats on the map.',
    },
    {
      key: 'hosts',
      label: 'Hosts',
      count: users.hosts,
      pct: users.hostSharePct,
      arc: hostArc,
      offset: -seekerArc,
      stroke: 'var(--brass-hover)',
      dotClass: 'bg-brass-hover',
      description:
        'Space owners who publish study hubs, configure seat maps, and check Seekers in.',
    },
    {
      key: 'admins',
      label: 'Administrators',
      count: users.admins,
      pct: users.adminSharePct,
      arc: adminArc,
      offset: -(seekerArc + hostArc),
      stroke: 'var(--forest-deep)',
      dotClass: 'bg-forest-deep',
      description:
        'Platform moderators verifying Spaces, reviewing reports, and managing refunds.',
    },
  ]

  const activeRoleSlice = roleSlices.find((r) => r.key === hoveredRole) ?? null

  const totalSpacesSafe = Math.max(spaces.total, 1)
  const paymentSumSafe = Math.max(payments.totalRecords, 1)

  const kpiCards = [
    {
      id: 'accounts',
      label: 'Registered Accounts',
      value: String(users.total),
      detail: `${users.seekers} Seekers · ${users.hosts} Hosts`,
      expandedDetail: `${users.seekers} Seekers, ${users.hosts} Hosts, and ${users.admins} Administrators active on Worq.`,
      icon: Users,
      cardClass:
        'border-emerald-300/70 bg-gradient-to-br from-emerald-50/85 via-card to-card hover:border-emerald-400',
      iconClass: 'bg-emerald-700 text-white shadow-xs',
      labelClass: 'text-emerald-950/75',
      valueClass: 'text-emerald-950',
      detailClass: 'text-emerald-900/80',
    },
    {
      id: 'ratio',
      label: 'Host : Seeker Ratio',
      value: users.hostToSeekerRatioLabel,
      detail: `${users.hostSharePct}% Hosts · ${users.seekerSharePct}% Seekers`,
      expandedDetail: `Platform supply-to-demand balance across ${users.total} registered accounts.`,
      icon: ShieldCheck,
      cardClass:
        'border-amber-300/75 bg-gradient-to-br from-amber-50/90 via-card to-card hover:border-amber-400',
      iconClass: 'bg-amber-500 text-amber-950 shadow-xs',
      labelClass: 'text-amber-950/75',
      valueClass: 'text-amber-950',
      detailClass: 'text-amber-900/80',
    },
    {
      id: 'spaces',
      label: 'Space Supply',
      value: String(spaces.total),
      detail: `${spaces.verified} live · ${spaces.pending} pending review`,
      expandedDetail: `${spaces.verified} Verified live on the map, ${spaces.pending} awaiting review, ${spaces.rejected + spaces.takenDown} inactive.`,
      icon: Building2,
      cardClass:
        'border-teal-300/70 bg-gradient-to-br from-teal-50/85 via-card to-card hover:border-teal-400',
      iconClass: 'bg-teal-700 text-white shadow-xs',
      labelClass: 'text-teal-950/75',
      valueClass: 'text-teal-950',
      detailClass: 'text-teal-900/80',
    },
    {
      id: 'volume',
      label: 'Sandbox Fee Volume',
      value: formatPeso(payments.grossPesoTotal),
      detail: `${payments.totalRecords}${payments.hasMoreRecords ? '+' : ''} holds · ${moderation.openReports} open reports`,
      expandedDetail: `${payments.paidCount} paid, ${payments.forfeitedCount} forfeited, ${payments.refundedCount} refunded, ${payments.refundableCount} eligible for refund.`,
      icon: CreditCard,
      cardClass:
        'border-forest-deep bg-gradient-to-br from-sidebar via-primary to-forest-deep text-white hover:border-brass/70',
      iconClass: 'bg-brass text-brass-foreground shadow-sm',
      labelClass: 'text-brass',
      valueClass: 'text-white',
      detailClass: 'text-white/80',
    },
  ]

  const spaceSegments = [
    {
      label: 'Verified Live',
      count: spaces.verified,
      pct: Math.round((spaces.verified / totalSpacesSafe) * 100),
      barClass: 'bg-emerald-600',
      pillClass: 'border-emerald-300 bg-emerald-50 text-emerald-950',
    },
    {
      label: 'Pending Review',
      count: spaces.pending,
      pct: Math.round((spaces.pending / totalSpacesSafe) * 100),
      barClass: 'bg-amber-500',
      pillClass: 'border-amber-300 bg-amber-50 text-amber-950',
    },
    {
      label: 'Rejected / Taken down',
      count: spaces.rejected + spaces.takenDown,
      pct: Math.round(((spaces.rejected + spaces.takenDown) / totalSpacesSafe) * 100),
      barClass: 'bg-rose-600',
      pillClass: 'border-rose-300 bg-rose-50 text-rose-950',
    },
  ]

  return (
    <section aria-labelledby="admin-analytics-heading" className="space-y-6">
      {/* Section Header with Hide/Show Details Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="admin-analytics-heading"
          className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
        >
          Platform Overview
        </h2>

        <Button
          type="button"
          variant="outline"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          data-testid="toggle-analytics-button"
          className="h-auto min-h-12 min-w-12 gap-2 rounded-full border-primary/30 bg-card px-5 py-2 text-xs font-semibold text-primary shadow-2xs transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
        >
          {expanded ? (
            <>
              <ChevronUp aria-hidden="true" className="size-4" />
              <span>Hide details</span>
            </>
          ) : (
            <>
              <ChevronDown aria-hidden="true" className="size-4" />
              <span>Show details</span>
            </>
          )}
        </Button>
      </div>

      {/* 4 Morphing KPI Cards: GPU-smooth CSS transition without layout-projection lag */}
      <div
        data-tour="admin-kpi-cards"
        className={cn(
          'grid gap-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          expanded
            ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
            : 'grid-cols-1 sm:grid-cols-2',
        )}
      >
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.id}
              className={cn(
                'group rounded-3xl border shadow-card transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-card-hover motion-reduce:transition-none',
                card.cardClass,
                expanded ? 'p-5' : 'p-7 sm:p-8',
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <p
                    className={cn(
                      'font-bold tracking-wide uppercase transition-all duration-300',
                      card.labelClass,
                      expanded ? 'text-xs' : 'text-xs sm:text-sm',
                    )}
                  >
                    {card.label}
                  </p>
                  <p
                    className={cn(
                      'font-heading font-bold tracking-tight tabular-nums transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      expanded ? 'text-3xl' : 'text-4xl sm:text-5xl',
                      card.valueClass,
                    )}
                  >
                    {card.value}
                  </p>
                  <p
                    className={cn(
                      'leading-relaxed transition-all duration-300',
                      card.detailClass,
                      expanded ? 'text-xs font-medium' : 'pt-1 text-sm font-medium',
                    )}
                  >
                    {expanded ? card.detail : card.expandedDetail}
                  </p>
                </div>
                <div
                  className={cn(
                    'flex shrink-0 items-center justify-center rounded-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    expanded ? 'size-11' : 'size-14',
                    card.iconClass,
                  )}
                >
                  <Icon aria-hidden="true" className={expanded ? 'size-5' : 'size-6'} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Smooth 60fps CSS Grid-Row Collapse/Expand for Detailed Analytics */}
      <div
        aria-hidden={!expanded}
        className={cn(
          'grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          expanded
            ? 'translate-y-0 grid-rows-[1fr] opacity-100'
            : 'pointer-events-none -translate-y-2 grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <div className="grid grid-cols-1 gap-5 pb-1 lg:grid-cols-12">
            {/* Card 1: Single Focused Chart Panel — Circle Graph by default, switchable to Line Graph */}
            <article
              data-tour="admin-analytics-charts"
              className="flex flex-col justify-between space-y-5 rounded-3xl border border-border/90 bg-card p-5 shadow-card sm:p-6 lg:col-span-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div>
                  <h3 className="font-heading text-lg font-bold text-foreground">
                    {primaryView === 'composition'
                      ? 'User Composition'
                      : 'Onboarding Trend'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {primaryView === 'composition'
                      ? 'Hover any slice of the circle chart to inspect role details'
                      : 'Daily Seeker & Host signups over time'}
                  </p>
                </div>

                {/* Primary View Switcher: Circle Graph vs Line Graph */}
                <div
                  role="group"
                  aria-label="Analytics chart view"
                  className="inline-flex rounded-full border border-border bg-surface-subtle p-1"
                >
                  <button
                    type="button"
                    onClick={() => setPrimaryView('composition')}
                    aria-pressed={primaryView === 'composition'}
                    data-testid="view-mode-composition"
                    className={cn(
                      'inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all',
                      primaryView === 'composition'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <PieChart className="size-3.5" aria-hidden="true" />
                    <span>Circle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimaryView('trend')}
                    aria-pressed={primaryView === 'trend'}
                    data-testid="view-mode-trend"
                    className={cn(
                      'inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all',
                      primaryView === 'trend'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <LineChart className="size-3.5" aria-hidden="true" />
                    <span>Line Graph</span>
                  </button>
                </div>
              </div>

              {primaryView === 'composition' ? (
                /* Focused Circle (Donut) Chart Alone with Full Details & Hover Inspection */
                <div className="space-y-4">
                  <div
                    data-testid="circle-hover-tooltip"
                    className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/6 px-4 py-2.5 text-xs"
                  >
                    {activeRoleSlice ? (
                      <div className="space-y-0.5">
                        <p className="font-bold text-foreground">
                          {activeRoleSlice.label}: {activeRoleSlice.count} accounts (
                          {activeRoleSlice.pct}%)
                        </p>
                        <p className="text-muted-foreground">
                          {activeRoleSlice.description}
                        </p>
                      </div>
                    ) : (
                      <p className="font-medium text-foreground/80">
                        Point your cursor at any colored segment of the circle chart or a
                        role below to see what it represents.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                    <div className="flex justify-center sm:col-span-5">
                      <div className="relative size-44 shrink-0">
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
                            stroke="var(--muted)"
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
                          <span className="font-heading text-3xl font-bold text-foreground tabular-nums">
                            {activeRoleSlice ? activeRoleSlice.count : users.total}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase">
                            {activeRoleSlice ? activeRoleSlice.label : 'Total Users'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ul className="space-y-3 sm:col-span-7">
                      {roleSlices.map((slice) => {
                        const isHovered = hoveredRole === slice.key
                        return (
                          <li
                            key={slice.key}
                            onMouseEnter={() => setHoveredRole(slice.key)}
                            onMouseLeave={() => setHoveredRole(null)}
                            className={cn(
                              'cursor-pointer rounded-2xl border p-3.5 transition-all',
                              isHovered
                                ? 'border-primary/50 bg-primary/8 shadow-2xs'
                                : 'border-border/80 bg-surface-subtle/60 hover:border-primary/35',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs font-bold">
                              <span className="flex items-center gap-2 text-foreground">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'size-3 shrink-0 rounded-sm',
                                    slice.dotClass,
                                  )}
                                />
                                {slice.label}
                              </span>
                              <span className="font-mono text-foreground tabular-nums">
                                {slice.count} ({slice.pct}%)
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {slice.description}
                            </p>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                </div>
              ) : (
                /* Interactive Line Graph Only + Explanations & Hover Tooltip */
                <div className="space-y-3">
                  <div
                    data-testid="chart-hover-tooltip"
                    className="flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-primary/6 px-4 py-2 text-xs"
                  >
                    {hoveredPoint ? (
                      <>
                        <span className="font-bold text-foreground">
                          {hoveredPoint.label} ({hoveredPoint.dateKey})
                        </span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {hoveredPoint.seekers} Seekers · {hoveredPoint.hosts} Hosts ·{' '}
                          <span className="text-primary">{hoveredPoint.total} total</span>
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-foreground/80">
                          Point your cursor at any spot on the line graph to view exact
                          daily registrations.
                        </span>
                        <span className="flex items-center gap-3 font-semibold text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-primary"
                            />
                            Seekers
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="size-2.5 rounded-full bg-brass-hover"
                            />
                            Hosts
                          </span>
                        </span>
                      </>
                    )}
                  </div>

                  {users.recentSignups.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-surface-subtle/60 p-8 text-center text-xs text-muted-foreground">
                      No account creation timestamps recorded yet.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border/75 bg-surface-subtle/50 p-4">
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
                            <stop offset="0%" stopColor="#173c2d" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#173c2d" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <line
                          x1="12"
                          y1="98"
                          x2="268"
                          y2="98"
                          stroke="var(--border)"
                          strokeWidth="1"
                        />
                        <line
                          x1="12"
                          y1="56"
                          x2="268"
                          y2="56"
                          stroke="var(--border)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <line
                          x1="12"
                          y1="16"
                          x2="268"
                          y2="16"
                          stroke="var(--border)"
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
                                    stroke="var(--brass-hover)"
                                    strokeWidth="2.4"
                                    strokeDasharray="4 3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    points={hostLine}
                                  />
                                  <polyline
                                    fill="none"
                                    stroke="var(--primary)"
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
                                        stroke="var(--primary)"
                                        strokeOpacity="0.35"
                                        strokeDasharray="2 2"
                                      />
                                    )}
                                    <circle
                                      cx={p.x}
                                      cy={p.yHost}
                                      r={isActive ? 5 : 3.5}
                                      fill="var(--brass)"
                                      stroke="var(--brass-hover)"
                                      strokeWidth="1.8"
                                    />
                                    <circle
                                      cx={p.x}
                                      cy={p.ySeeker}
                                      r={isActive ? 5.5 : 4}
                                      fill="var(--primary)"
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
                                        fill="var(--primary)"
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
                                      fill={
                                        isActive
                                          ? 'var(--primary)'
                                          : 'var(--muted-foreground)'
                                      }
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

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Tracks daily account registrations across Seekers (solid forest) and
                    Hosts (warm brass) over the latest active signup window.
                  </p>
                </div>
              )}
            </article>

            {/* Card 2: Clean Operations Pipeline (Spaces, Fees & Moderation) */}
            <article
              data-tour="admin-operations-pipeline"
              className="flex flex-col justify-between space-y-5 rounded-3xl border border-border/90 bg-card p-5 shadow-card sm:p-6 lg:col-span-5"
            >
              <div className="flex items-center gap-3 border-b border-border/70 pb-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-950 ring-1 ring-amber-300/70">
                  <Activity aria-hidden="true" className="size-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-foreground">
                    Operations Pipeline
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Spaces, fee ledger &amp; moderation health
                  </p>
                </div>
              </div>

              {/* Space Supply Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-foreground">Space Verification Mix</span>
                  <span className="font-mono text-muted-foreground tabular-nums">
                    {spaces.total} total
                  </span>
                </div>

                <div
                  role="img"
                  aria-label="Space verification proportions"
                  className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
                >
                  {spaceSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className={cn('h-full transition-all', seg.barClass)}
                      style={{ width: `${seg.pct}%` }}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {spaceSegments.map((seg) => (
                    <div
                      key={seg.label}
                      className={cn(
                        'rounded-2xl border px-3 py-2.5 text-xs',
                        seg.pillClass,
                      )}
                    >
                      <p className="truncate font-semibold">{seg.label}</p>
                      <p className="mt-0.5 font-heading text-lg font-bold tabular-nums">
                        {seg.count}{' '}
                        <span className="font-mono text-[11px] font-medium opacity-75">
                          ({seg.pct}%)
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fee Ledger & Moderation Summary */}
              <div className="space-y-3 border-t border-border/70 pt-4 text-xs">
                <div className="space-y-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/55 p-3.5">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-emerald-950">
                      <CreditCard
                        className="size-3.5 text-emerald-700"
                        aria-hidden="true"
                      />
                      <span>Fee Ledger</span>
                    </span>
                    <span className="font-mono text-emerald-900/80 tabular-nums">
                      {payments.paidCount} paid · {payments.forfeitedCount} forfeited ·{' '}
                      {payments.refundedCount} refunded
                    </span>
                  </div>
                  <div
                    role="img"
                    aria-label="Fee status proportions"
                    className="flex h-2.5 w-full overflow-hidden rounded-full bg-emerald-100"
                  >
                    <div
                      className="bg-emerald-600"
                      style={{
                        width: `${Math.round((payments.paidCount / paymentSumSafe) * 100)}%`,
                      }}
                    />
                    <div
                      className="bg-amber-500"
                      style={{
                        width: `${Math.round((payments.forfeitedCount / paymentSumSafe) * 100)}%`,
                      }}
                    />
                    <div
                      className="bg-sky-600"
                      style={{
                        width: `${Math.round((payments.refundedCount / paymentSumSafe) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/55 px-3.5 py-3">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-950">
                    <MessageSquare
                      className="size-3.5 text-amber-700"
                      aria-hidden="true"
                    />
                    <span>Review Health</span>
                  </span>
                  <span className="font-mono font-semibold text-amber-900/85 tabular-nums">
                    {moderation.visibleReviews} visible · {moderation.openReports} open
                    reports · {moderation.hiddenReviews} hidden
                  </span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
