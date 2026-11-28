'use client'

import { useMemo, useState } from 'react'
import {
  Activity,
  Building2,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  LineChart,
  Star,
  Users,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { HostPortalAnalytics, HostSpaceMetrics } from '@/lib/data/host-analytics'
import { cn } from '@/lib/utils'

interface HostAnalyticsPanelProps {
  analytics: HostPortalAnalytics
}

type BreakdownFilter = 'all' | 'verified' | 'pending' | 'attention'

const statusTag: Record<
  'verified' | 'pending' | 'rejected' | 'taken_down',
  { label: string; className: string }
> = {
  verified: {
    label: 'Verified',
    className: 'border-primary/25 bg-accent text-primary',
  },
  pending: {
    label: 'Pending',
    className: 'border-brass-border/60 bg-brass-soft text-brass-foreground',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
  taken_down: {
    label: 'Taken down',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
}

const DONUT_RADIUS = 44
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

function shortHubLabel(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length <= 13) return trimmed
  return `${trimmed.slice(0, 11)}…`
}

/**
 * Executive Host Analytics Suite (STORY-17):
 * Highlights critical live occupancy & hold metrics, renders an interactive SVG
 * Occupancy Rate line & area graph with full-width cursor hover tooltips, and
 * presents a clean, progressive-disclosure Raw Hub Breakdown.
 */
export function HostAnalyticsPanel({ analytics }: HostAnalyticsPanelProps) {
  const [expanded, setExpanded] = useState(true)
  const [breakdownFilter, setBreakdownFilter] = useState<BreakdownFilter>('all')
  const [hoveredHubId, setHoveredHubId] = useState<string | null>(null)
  const [selectedHubId, setSelectedHubId] = useState<string | null>(null)
  const [expandedHubIds, setExpandedHubIds] = useState<Record<string, boolean>>({})

  const spaceMetrics = useMemo(() => Object.values(analytics.bySpaceId), [analytics])

  const filteredMetrics = useMemo(() => {
    const list = spaceMetrics.filter((row) => {
      if (breakdownFilter === 'verified') return row.status === 'verified'
      if (breakdownFilter === 'pending') return row.status === 'pending'
      if (breakdownFilter === 'attention') {
        return row.status === 'rejected' || row.status === 'taken_down'
      }
      return true
    })
    return [...list].sort((a, b) => b.utilizationPercent - a.utilizationPercent)
  }, [spaceMetrics, breakdownFilter])

  const heldTotal = analytics.reservedUnits + analytics.pendingPaymentUnits
  const totalUnitsSafe = Math.max(analytics.totalUnits, 1)
  const occupiedArc = (analytics.occupiedUnits / totalUnitsSafe) * DONUT_CIRCUMFERENCE
  const heldArc = (heldTotal / totalUnitsSafe) * DONUT_CIRCUMFERENCE
  const openArc = (analytics.availableUnits / totalUnitsSafe) * DONUT_CIRCUMFERENCE

  // Build Occupancy Rate line graph points: if the Host has multiple hubs, plot
  // live occupancy across hubs; if 1 hub, plot its 4-stage capacity curve.
  const lineSeries = useMemo(() => {
    if (spaceMetrics.length >= 2) {
      return spaceMetrics.slice(0, 8).map((row) => ({
        id: row.spaceId,
        label: shortHubLabel(row.spaceName),
        fullName: row.spaceName,
        utilization: row.utilizationPercent,
        occupiedAndHeld: row.occupiedUnits + row.reservedUnits + row.pendingPaymentUnits,
        open: row.availableUnits,
        total: row.totalUnits,
      }))
    }
    const single: HostSpaceMetrics | undefined = spaceMetrics[0]
    if (!single) return []
    const held = single.reservedUnits + single.pendingPaymentUnits
    const totalSafe = Math.max(single.totalUnits, 1)
    return [
      {
        id: `${single.spaceId}-mapped`,
        label: 'Mapped',
        fullName: `${single.spaceName} · Total Mapped`,
        utilization: 100,
        occupiedAndHeld: single.totalUnits,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-open`,
        label: 'Open',
        fullName: `${single.spaceName} · Available`,
        utilization: Math.round((single.availableUnits / totalSafe) * 100),
        occupiedAndHeld: 0,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-in-use`,
        label: 'In Use',
        fullName: `${single.spaceName} · Occupied`,
        utilization: Math.round((single.occupiedUnits / totalSafe) * 100),
        occupiedAndHeld: single.occupiedUnits,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-held`,
        label: 'Held',
        fullName: `${single.spaceName} · Reserved / Held`,
        utilization: Math.round((held / totalSafe) * 100),
        occupiedAndHeld: held,
        open: single.availableUnits,
        total: single.totalUnits,
      },
    ]
  }, [spaceMetrics])

  // SVG coordinate space
  const chartW = 560
  const chartH = 210
  const padL = 40
  const padR = 24
  const padT = 38
  const padB = 34
  const plotW = chartW - padL - padR
  const plotH = chartH - padT - padB

  const coords = lineSeries.map((pt, idx) => {
    const x =
      lineSeries.length === 1
        ? padL + plotW / 2
        : padL + (idx / Math.max(lineSeries.length - 1, 1)) * plotW
    const y = padT + plotH - (pt.utilization / 100) * plotH
    return { ...pt, x, y }
  })

  const activeCoord =
    coords.find((c) => c.id === hoveredHubId) ??
    coords.find((c) => c.id === selectedHubId) ??
    coords[0] ??
    null

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(' ')
  const firstCoord = coords[0]
  const lastCoord = coords[coords.length - 1]
  const areaPath =
    firstCoord && lastCoord
      ? `M ${firstCoord.x},${padT + plotH} L ${coords
          .map((c) => `${c.x},${c.y}`)
          .join(' L ')} L ${lastCoord.x},${padT + plotH} Z`
      : ''

  const stepWidth = coords.length > 1 ? plotW / (coords.length - 1) : plotW

  const toggleHubRow = (spaceId: string) => {
    setExpandedHubIds((prev) => ({ ...prev, [spaceId]: !prev[spaceId] }))
  }

  return (
    <section
      aria-labelledby="host-analytics-heading"
      className="space-y-5 rounded-3xl border border-border/80 bg-card/85 p-4 wrap-anywhere shadow-card sm:p-6"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sidebar text-brass shadow-2xs">
            <LineChart aria-hidden="true" className="size-5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
              Portfolio Telemetry · Live Postgres
            </p>
            <h2
              id="host-analytics-heading"
              className="font-heading text-xl font-bold tracking-[-0.02em] wrap-anywhere text-foreground sm:text-2xl"
            >
              Study Hub Analytics &amp; Breakdown
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-brass-border/70 bg-brass-soft px-3.5 py-1.5 font-mono text-xs font-semibold text-brass-foreground shadow-2xs">
            <span aria-hidden="true" className="size-2 rounded-full bg-brass-hover" />
            <span>{analytics.activeHoldsCount} active holds right now</span>
          </span>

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
      </div>

      {/* 4 Highlighted Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Highlighted Hero Metric: Live Occupancy */}
        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-secondary/50 p-4 shadow-2xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
            <Activity className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-primary">
              Live Occupancy
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {analytics.overallUtilizationPercent}%
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.occupiedUnits} in use · {analytics.availableUnits} open
            </p>
          </div>
        </div>

        {/* Highlighted Metric: Active Holds & Reservations */}
        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-brass-border/60 bg-brass-soft/45 p-4 shadow-2xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brass text-brass-foreground shadow-xs">
            <Users className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-brass-foreground">
              Reserved &amp; Held
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {heldTotal}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.reservedUnits} reserved · {analytics.pendingPaymentUnits}{' '}
              awaiting pay
            </p>
          </div>
        </div>

        {/* Portfolio Capacity */}
        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
            <LayoutGrid className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Mapped Capacity
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {analytics.totalUnits}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.verifiedSpaces} live · {analytics.pendingSpaces} pending hubs
            </p>
          </div>
        </div>

        {/* Seeker Rating */}
        <div className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
            <Star className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Seeker Rating
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {analytics.averageRating !== null ? `${analytics.averageRating} ★` : '—'}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.totalReviews === 1
                ? '1 verified review'
                : `${analytics.totalReviews} verified reviews`}
            </p>
          </div>
        </div>
      </div>

      {expanded && (
        <div className="space-y-5">
          {/* Occupancy Rate Line Graph + Seat State Distribution */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Interactive Occupancy Rate Line & Area Chart */}
            <article className="flex flex-col justify-between space-y-4 rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 sm:p-5 lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                    {spaceMetrics.length >= 2
                      ? 'Cross-Hub Occupancy Rate'
                      : 'Hub Capacity Occupancy'}
                  </p>
                  <h3 className="font-heading text-lg font-bold wrap-anywhere text-foreground">
                    Live Occupancy Rate (%)
                  </h3>
                </div>

                {activeCoord ? (
                  <div className="rounded-xl border border-primary/25 bg-card px-3 py-1.5 text-right shadow-2xs">
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      {activeCoord.fullName}
                    </p>
                    <p className="font-mono text-sm font-bold text-primary tabular-nums">
                      {activeCoord.utilization}% occupied · {activeCoord.occupiedAndHeld}/
                      {activeCoord.total} units
                    </p>
                  </div>
                ) : null}
              </div>

              {coords.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="w-full">
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH}`}
                      role="img"
                      aria-label="Interactive line graph showing live occupancy rate across your study hubs"
                      onMouseLeave={() => setHoveredHubId(null)}
                      className="h-52 w-full overflow-visible sm:h-56"
                    >
                      <defs>
                        <linearGradient
                          id="host-occupancy-area"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#173c2d" stopOpacity="0.24" />
                          <stop offset="100%" stopColor="#173c2d" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {/* Horizontal Reference Gridlines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                        const y = padT + plotH - ratio * plotH
                        const tickLabel = `${Math.round(ratio * 100)}%`
                        return (
                          <g key={ratio}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={chartW - padR}
                              y2={y}
                              stroke="currentColor"
                              strokeOpacity="0.12"
                              strokeDasharray={ratio === 0 ? undefined : '4 4'}
                            />
                            <text
                              x={padL - 8}
                              y={y + 3.5}
                              textAnchor="end"
                              className="fill-muted-foreground font-mono text-[10px] tabular-nums"
                            >
                              {tickLabel}
                            </text>
                          </g>
                        )
                      })}

                      {/* Soft Area Under Occupancy Curve */}
                      <path d={areaPath} fill="url(#host-occupancy-area)" />

                      {/* Occupancy Line */}
                      {coords.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#173c2d"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={linePoints}
                        />
                      )}

                      {/* Active Crosshair Guide */}
                      {activeCoord && (
                        <line
                          x1={activeCoord.x}
                          y1={padT}
                          x2={activeCoord.x}
                          y2={padT + plotH}
                          stroke="#b68422"
                          strokeOpacity="0.55"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                      )}

                      {/* Data Points + Always-Visible % Labels + Full-Column Hover Bands */}
                      {coords.map((pt) => {
                        const isActive = activeCoord?.id === pt.id
                        const bandLeft = Math.max(padL, pt.x - stepWidth / 2)
                        const bandRight = Math.min(chartW - padR, pt.x + stepWidth / 2)
                        const bandWidth = Math.max(24, bandRight - bandLeft)

                        return (
                          <g key={pt.id}>
                            {/* Value badge above every data point so no part looks blank */}
                            <text
                              x={pt.x}
                              y={Math.max(14, pt.y - 11)}
                              textAnchor="middle"
                              className={cn(
                                'font-mono text-[10px] tabular-nums',
                                isActive
                                  ? 'fill-primary font-bold'
                                  : 'fill-muted-foreground font-semibold',
                              )}
                            >
                              {pt.utilization}%
                            </text>

                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isActive ? 6.5 : 4.5}
                              fill={isActive ? '#e7cb83' : '#173c2d'}
                              stroke="#173c2d"
                              strokeWidth="2.5"
                            />

                            <text
                              x={pt.x}
                              y={chartH - 10}
                              textAnchor="middle"
                              className={cn(
                                'font-mono text-[10px]',
                                isActive
                                  ? 'fill-foreground font-bold'
                                  : 'fill-muted-foreground',
                              )}
                            >
                              {pt.label}
                            </text>

                            {/* Wide transparent hover/click band across entire column */}
                            <rect
                              x={bandLeft}
                              y={padT - 8}
                              width={bandWidth}
                              height={plotH + 16}
                              fill="transparent"
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredHubId(pt.id)}
                              onClick={() => setSelectedHubId(pt.id)}
                            />
                          </g>
                        )
                      })}

                      {/* Floating SVG Tooltip Pill on Active Point */}
                      {activeCoord && (
                        <g
                          transform={`translate(${Math.min(
                            Math.max(activeCoord.x, padL + 66),
                            chartW - padR - 66,
                          )}, ${Math.max(18, activeCoord.y - 26)})`}
                          className="pointer-events-none"
                        >
                          <rect
                            x="-64"
                            y="-15"
                            width="128"
                            height="22"
                            rx="8"
                            fill="#173c2d"
                          />
                          <text
                            x="0"
                            y="-1"
                            textAnchor="middle"
                            className="fill-white font-mono text-[10px] font-semibold tabular-nums"
                          >
                            {activeCoord.utilization}% · {activeCoord.occupiedAndHeld}/
                            {activeCoord.total} used
                          </text>
                        </g>
                      )}
                    </svg>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Move your cursor across the chart to inspect any hub&apos;s live
                    occupancy rate and seat count.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Add mapped units to visualize your live occupancy trend.
                </p>
              )}
            </article>

            {/* Seat State Distribution Donut Card */}
            <article className="flex flex-col justify-between space-y-4 rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 sm:p-5">
              <div className="space-y-0.5">
                <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-primary uppercase">
                  Floor Composition
                </p>
                <h3 className="font-heading text-lg font-bold text-foreground">
                  Portfolio Seat Mix
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <div className="relative flex size-28 shrink-0 items-center justify-center">
                  <svg
                    viewBox="0 0 112 112"
                    role="img"
                    aria-label={`Seat mix: ${analytics.occupiedUnits} in use, ${heldTotal} reserved or held, ${analytics.availableUnits} open`}
                    className="size-full -rotate-90"
                  >
                    <circle
                      cx="56"
                      cy="56"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="13"
                      className="text-muted"
                    />
                    {analytics.occupiedUnits > 0 && (
                      <circle
                        cx="56"
                        cy="56"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke="#173c2d"
                        strokeWidth="13"
                        strokeDasharray={`${occupiedArc} ${DONUT_CIRCUMFERENCE}`}
                        strokeDashoffset={0}
                      />
                    )}
                    {heldTotal > 0 && (
                      <circle
                        cx="56"
                        cy="56"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke="#b68422"
                        strokeWidth="13"
                        strokeDasharray={`${heldArc} ${DONUT_CIRCUMFERENCE}`}
                        strokeDashoffset={-occupiedArc}
                      />
                    )}
                    {analytics.availableUnits > 0 && (
                      <circle
                        cx="56"
                        cy="56"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke="#94c686"
                        strokeWidth="13"
                        strokeDasharray={`${openArc} ${DONUT_CIRCUMFERENCE}`}
                        strokeDashoffset={-(occupiedArc + heldArc)}
                      />
                    )}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-heading text-lg font-bold text-foreground tabular-nums">
                      {analytics.overallUtilizationPercent}%
                    </span>
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                      used
                    </span>
                  </div>
                </div>

                <ul className="min-w-0 flex-1 space-y-2.5 text-xs">
                  <li className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-sm bg-primary"
                      />
                      In use
                    </span>
                    <span className="font-mono tabular-nums">
                      {analytics.occupiedUnits}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-sm bg-brass-hover"
                      />
                      Reserved / Held
                    </span>
                    <span className="font-mono tabular-nums">{heldTotal}</span>
                  </li>
                  <li className="flex items-center justify-between gap-2 font-semibold">
                    <span className="flex items-center gap-1.5 text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-sm bg-[#94c686]"
                      />
                      Open now
                    </span>
                    <span className="font-mono tabular-nums">
                      {analytics.availableUnits}
                    </span>
                  </li>
                </ul>
              </div>

              <p className="border-t border-border/70 pt-3 text-xs text-muted-foreground">
                Live seat states update from walk-in check-ins and Seeker holds.
              </p>
            </article>
          </div>

          {/* Clean, Progressive-Disclosure Raw Hub Breakdown */}
          {spaceMetrics.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-border/80 bg-card p-4 shadow-2xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Building2 aria-hidden="true" className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading text-base font-bold text-foreground sm:text-lg">
                      Raw Hub Breakdown
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Select any hub row to inspect full seat counts and ratings.
                    </p>
                  </div>
                </div>

                <div
                  role="group"
                  aria-label="Filter hub breakdown by status"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {(
                    [
                      { key: 'all', label: `All (${spaceMetrics.length})` },
                      {
                        key: 'verified',
                        label: `Verified (${analytics.verifiedSpaces})`,
                      },
                      { key: 'pending', label: `Pending (${analytics.pendingSpaces})` },
                      {
                        key: 'attention',
                        label: `Needs action (${analytics.needsActionSpaces})`,
                      },
                    ] as const
                  ).map((item) => (
                    <Button
                      key={item.key}
                      type="button"
                      variant={breakdownFilter === item.key ? 'default' : 'outline'}
                      onClick={() => setBreakdownFilter(item.key)}
                      className="h-auto min-h-12 min-w-12 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-normal"
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>

              {filteredMetrics.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-surface-subtle/60 px-4 py-6 text-center text-sm text-muted-foreground">
                  No hubs match this status filter.
                </p>
              ) : (
                <ul className="divide-y divide-border/70 rounded-2xl border border-border/70 bg-surface-subtle/35">
                  {filteredMetrics.map((row) => {
                    const badge = statusTag[row.status]
                    const reservedAll = row.reservedUnits + row.pendingPaymentUnits
                    const isRowOpen = Boolean(expandedHubIds[row.spaceId])

                    return (
                      <li key={row.spaceId} className="p-3.5 sm:px-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          {/* Compact Left: Hub Name + Status */}
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                            <h4 className="font-heading text-sm font-bold wrap-anywhere text-foreground sm:text-base">
                              {row.spaceName}
                            </h4>
                            <span
                              className={cn(
                                'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-normal',
                                badge.className,
                              )}
                            >
                              {badge.label}
                            </span>
                          </div>

                          {/* Compact Right: Clean Load Bar + % + Expand Toggle */}
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2">
                              <div
                                aria-hidden="true"
                                className="h-2 w-20 overflow-hidden rounded-full bg-secondary sm:w-28"
                              >
                                <div
                                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                                  style={{ width: `${row.utilizationPercent}%` }}
                                />
                              </div>
                              <span className="font-mono text-sm font-bold text-primary tabular-nums">
                                {row.utilizationPercent}%
                              </span>
                            </div>

                            <Button
                              type="button"
                              variant="ghost"
                              aria-expanded={isRowOpen}
                              onClick={() => toggleHubRow(row.spaceId)}
                              className="h-auto min-h-12 min-w-12 gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-card"
                            >
                              <span>{isRowOpen ? 'Less' : 'Details'}</span>
                              {isRowOpen ? (
                                <ChevronUp aria-hidden="true" className="size-3.5" />
                              ) : (
                                <ChevronDown aria-hidden="true" className="size-3.5" />
                              )}
                            </Button>
                          </div>
                        </div>

                        {/* Progressive Disclosure Detail Drawer */}
                        {isRowOpen && (
                          <div className="mt-3 space-y-2.5 border-t border-border/60 pt-3">
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                              <div className="rounded-xl border border-border/60 bg-card px-3 py-2">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase">
                                  Total Units
                                </p>
                                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                                  {row.totalUnits}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border/60 bg-card px-3 py-2">
                                <p className="text-[10px] font-semibold text-primary uppercase">
                                  Open
                                </p>
                                <p className="font-mono text-sm font-bold text-primary tabular-nums">
                                  {row.availableUnits}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border/60 bg-card px-3 py-2">
                                <p className="text-[10px] font-semibold text-muted-foreground uppercase">
                                  In use
                                </p>
                                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                                  {row.occupiedUnits}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border/60 bg-card px-3 py-2">
                                <p className="text-[10px] font-semibold text-brass-foreground uppercase">
                                  Reserved
                                </p>
                                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                                  {reservedAll}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span className="font-mono font-semibold text-foreground tabular-nums">
                                {row.averageRating !== null
                                  ? `${row.averageRating} ★ (${row.reviewCount} ${row.reviewCount === 1 ? 'review' : 'reviews'})`
                                  : 'No reviews yet'}
                              </span>
                              <span className="font-mono tabular-nums">
                                {row.activeHoldsCount}{' '}
                                {row.activeHoldsCount === 1
                                  ? 'active hold'
                                  : 'active holds'}
                              </span>
                            </div>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
