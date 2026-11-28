'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  MessageSquare,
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

/**
 * Custom accessible SVG analytics suite for Administrators (STORY-17):
 * Graphs real Postgres profile counts (Seekers vs Hosts vs Admins + signup trend),
 * Space verification pipeline & price tiers, sandbox payment distribution, and
 * review moderation health over the #EFE1CE 60/30/10 design system.
 */
export function AdminAnalyticsOverview({ analytics }: AdminAnalyticsOverviewProps) {
  const [expanded, setExpanded] = useState(true)
  const { users, spaces, payments, moderation } = analytics

  // Donut segments calculation
  const totalAccounts = Math.max(users.total, 1)
  const seekerArc = (users.seekers / totalAccounts) * DONUT_CIRCUMFERENCE
  const hostArc = (users.hosts / totalAccounts) * DONUT_CIRCUMFERENCE
  const adminArc = (users.admins / totalAccounts) * DONUT_CIRCUMFERENCE

  // Signup bar scaling
  const maxDailyTotal = Math.max(
    1,
    ...users.recentSignups.map((point) =>
      Math.max(point.seekers, point.hosts, point.total),
    ),
  )

  const totalSpacesSafe = Math.max(spaces.total, 1)
  const paymentSumSafe = Math.max(payments.totalRecords, 1)

  return (
    <section
      aria-labelledby="admin-analytics-heading"
      className="space-y-4 rounded-3xl border border-border/80 bg-card/85 p-4 wrap-anywhere shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sidebar text-brass shadow-2xs">
            <BarChart3 aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
              Platform Telemetry · Live Postgres
            </p>
            <h2
              id="admin-analytics-heading"
              className="font-heading text-xl font-bold tracking-[-0.02em] wrap-anywhere text-foreground sm:text-2xl"
            >
              Users, Spaces &amp; Payments Overview
            </h2>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="h-auto min-h-12 max-w-full min-w-12 gap-2 rounded-xl border-border bg-card px-4 py-2 text-xs font-semibold whitespace-normal hover:bg-surface-subtle"
        >
          {expanded ? (
            <>
              <ChevronUp aria-hidden="true" className="size-4 text-primary" />
              <span>Hide analytics</span>
            </>
          ) : (
            <>
              <ChevronDown aria-hidden="true" className="size-4 text-primary" />
              <span>Show analytics</span>
            </>
          )}
        </Button>
      </div>

      {/* 4 High-Contrast Platform Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <Users aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Registered Accounts
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {users.total}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {users.seekers} Seekers · {users.hosts} Hosts
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brass-soft text-brass-foreground">
            <ShieldCheck aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Host : Seeker Ratio
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {users.hostToSeekerRatioLabel}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {users.hostSharePct}% Hosts · {users.seekerSharePct}% Seekers
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <Building2 aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Space Supply
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {spaces.total}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {spaces.verified} live · {spaces.pending} pending review
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <CreditCard aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Sandbox Fee Volume
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-primary tabular-nums">
              {formatPeso(payments.grossPesoTotal)}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {payments.totalRecords}
              {payments.hasMoreRecords ? '+' : ''} holds · {moderation.openReports} open
              reports
            </p>
          </div>
        </div>
      </div>

      {/* Expandable Interactive SVG Chart Grid */}
      {expanded && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Graph 1: Role Mix Donut + Breakdown Bars (Seekers vs Hosts vs Admins) */}
          <article className="flex flex-col justify-between space-y-4 rounded-2xl border border-border/80 bg-surface-subtle/50 p-5">
            <div className="space-y-0.5">
              <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                User Composition
              </p>
              <h3 className="font-heading text-lg font-bold text-foreground">
                Seekers vs Hosts
              </h3>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 sm:flex-nowrap">
              <div className="relative size-36 shrink-0">
                <svg
                  viewBox="0 0 120 120"
                  role="img"
                  aria-label={`Account split: ${users.seekers} Seekers (${users.seekerSharePct}%), ${users.hosts} Hosts (${users.hostSharePct}%), ${users.admins} Administrators (${users.adminSharePct}%)`}
                  className="size-full -rotate-90"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r={DONUT_RADIUS}
                    fill="none"
                    stroke="var(--muted)"
                    strokeWidth="15"
                  />
                  {users.seekers > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="15"
                      strokeDasharray={`${seekerArc} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={0}
                    />
                  )}
                  {users.hosts > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="var(--brass-hover)"
                      strokeWidth="15"
                      strokeDasharray={`${hostArc} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={-seekerArc}
                    />
                  )}
                  {users.admins > 0 && (
                    <circle
                      cx="60"
                      cy="60"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="var(--forest-deep)"
                      strokeWidth="15"
                      strokeDasharray={`${adminArc} ${DONUT_CIRCUMFERENCE}`}
                      strokeDashoffset={-(seekerArc + hostArc)}
                    />
                  )}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-heading text-2xl font-bold text-foreground tabular-nums">
                    {users.total}
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-muted-foreground uppercase">
                    Users
                  </span>
                </div>
              </div>

              <ul className="min-w-0 flex-1 space-y-2.5 text-xs">
                <li>
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-sm bg-primary"
                      />
                      Seekers
                    </span>
                    <span className="font-mono tabular-nums">
                      {users.seekers} ({users.seekerSharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${users.seekerSharePct}%` }}
                    />
                  </div>
                </li>

                <li>
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-sm bg-brass-hover"
                      />
                      Hosts
                    </span>
                    <span className="font-mono tabular-nums">
                      {users.hosts} ({users.hostSharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brass-hover"
                      style={{ width: `${users.hostSharePct}%` }}
                    />
                  </div>
                </li>

                <li>
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-sm bg-forest-deep"
                      />
                      Admins
                    </span>
                    <span className="font-mono tabular-nums">
                      {users.admins} ({users.adminSharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-forest-deep"
                      style={{ width: `${users.adminSharePct}%` }}
                    />
                  </div>
                </li>
              </ul>
            </div>
          </article>

          {/* Graph 2: Recent Account Registration Velocity SVG Line & Area Chart */}
          <article className="flex flex-col justify-between space-y-4 rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                  Onboarding Trend
                </p>
                <h3 className="font-heading text-lg font-bold text-foreground">
                  Signups by Role &amp; Day
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-3.5 rounded-full bg-primary"
                  />
                  Seekers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-0.5 w-3.5 rounded-full bg-brass-hover"
                  />
                  Hosts
                </span>
              </div>
            </div>

            {users.recentSignups.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                No account creation timestamps recorded yet.
              </p>
            ) : (
              <div className="rounded-2xl border border-border/70 bg-card p-3.5">
                <svg
                  viewBox="0 0 280 132"
                  role="img"
                  aria-label="Line graph showing Seeker and Host signups per day"
                  className="h-36 w-full overflow-visible"
                >
                  <defs>
                    <linearGradient id="admin-seeker-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#173c2d" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#173c2d" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* Baseline gridlines */}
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
                    const seekerLine = pts.map((p) => `${p.x},${p.ySeeker}`).join(' ')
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
                              strokeWidth="2.2"
                              strokeDasharray="4 3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={hostLine}
                            />
                            <polyline
                              fill="none"
                              stroke="var(--primary)"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={seekerLine}
                            />
                          </>
                        )}
                        {pts.map((p) => (
                          <g key={p.dateKey}>
                            <circle
                              cx={p.x}
                              cy={p.yHost}
                              r="3.5"
                              fill="var(--brass)"
                              stroke="var(--brass-hover)"
                              strokeWidth="1.8"
                            />
                            <circle
                              cx={p.x}
                              cy={p.ySeeker}
                              r="4"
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
                              fontWeight="600"
                              fill="var(--muted-foreground)"
                            >
                              {p.label}
                            </text>
                          </g>
                        ))}
                      </>
                    )
                  })()}
                </svg>
              </div>
            )}
          </article>

          {/* Graph 3: Space Verification Pipeline & Payments/Moderation Health */}
          <article className="flex flex-col justify-between space-y-4 rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 sm:p-5">
            <div className="space-y-0.5">
              <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                Operations Pipeline
              </p>
              <h3 className="font-heading text-lg font-bold text-foreground">
                Spaces &amp; Moderation Mix
              </h3>
            </div>

            <div className="space-y-3 text-xs">
              {[
                {
                  label: 'Verified Live',
                  count: spaces.verified,
                  barClass: 'bg-primary',
                },
                {
                  label: 'Pending Review',
                  count: spaces.pending,
                  barClass: 'bg-brass-hover',
                },
                {
                  label: 'Rejected / Taken down',
                  count: spaces.rejected + spaces.takenDown,
                  barClass: 'bg-destructive',
                },
              ].map((row) => {
                const widthPct = Math.round((row.count / totalSpacesSafe) * 100)
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span className="text-foreground">{row.label}</span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {row.count} ({widthPct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn('h-full rounded-full', row.barClass)}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}

              {/* Segmented Sandbox Payment Mix Bar */}
              <div className="space-y-1.5 border-t border-border/70 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span className="text-foreground">Fee Ledger Mix</span>
                  <span className="font-mono text-muted-foreground tabular-nums">
                    {payments.paidCount} paid · {payments.forfeitedCount} forfeited ·{' '}
                    {payments.refundedCount} refunded
                  </span>
                </div>
                <div
                  role="img"
                  aria-label="Fee status proportions"
                  className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="bg-primary"
                    style={{
                      width: `${Math.round((payments.paidCount / paymentSumSafe) * 100)}%`,
                    }}
                  />
                  <div
                    className="bg-brass-hover"
                    style={{
                      width: `${Math.round((payments.forfeitedCount / paymentSumSafe) * 100)}%`,
                    }}
                  />
                  <div
                    className="bg-forest-deep"
                    style={{
                      width: `${Math.round((payments.refundedCount / paymentSumSafe) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <Link
                href="/admin/moderation"
                className="inline-flex h-auto min-h-12 max-w-full min-w-12 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold whitespace-normal text-foreground hover:border-primary/45 hover:bg-surface-subtle"
              >
                <MessageSquare
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-primary"
                />
                <span>
                  Reviews ({moderation.visibleReviews} visible / {moderation.openReports}{' '}
                  reports)
                </span>
              </Link>
              <Link
                href="/admin/payments"
                className="inline-flex h-auto min-h-12 max-w-full min-w-12 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold whitespace-normal text-foreground hover:border-primary/45 hover:bg-surface-subtle"
              >
                <CreditCard aria-hidden="true" className="size-3.5 text-primary" />
                <span>{payments.refundableCount} refundable</span>
              </Link>
            </div>
          </article>
        </div>
      )}
    </section>
  )
}
