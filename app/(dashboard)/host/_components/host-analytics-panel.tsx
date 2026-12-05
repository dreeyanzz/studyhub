'use client'

import { type ReactNode, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Star,
  Users,
} from 'lucide-react'

import type { HostPortalAnalytics, HostSpaceMetrics } from '@/lib/data/host-analytics'
import { cn } from '@/lib/utils'

import { HOST_INDICATOR_SPRING } from './host-motion'

interface HostAnalyticsPanelProps {
  analytics: HostPortalAnalytics
  section?: 'overview' | 'breakdown' | 'all'
  closingAction?: ReactNode
}

type BreakdownFilter = 'all' | 'verified' | 'pending' | 'attention'

const statusTone: Record<
  'verified' | 'pending' | 'rejected' | 'taken_down',
  { label: string; tone: 'verified' | 'pending' | 'attention' }
> = {
  verified: { label: 'Verified', tone: 'verified' },
  pending: { label: 'Pending', tone: 'pending' },
  rejected: { label: 'Rejected', tone: 'attention' },
  taken_down: { label: 'Taken down', tone: 'attention' },
}

const DONUT_RADIUS = 44
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

function shortSpaceLabel(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length <= 12) return trimmed
  return `${trimmed.slice(0, 11)}…`
}

function KpiMeterSvg({
  ratio,
  color,
  track = '#e5eddc',
  label,
}: {
  ratio: number
  color: string
  track?: string
  label: string
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
  const fillWidth = Math.max(clamped > 0 ? 6 : 0, Math.round(clamped * 160))

  return (
    <svg
      viewBox="0 0 160 8"
      role="img"
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full"
      preserveAspectRatio="none"
    >
      <rect x="0" y="0" width="160" height="8" rx="4" fill={track} />
      {fillWidth > 0 && (
        <rect x="0" y="0" width={fillWidth} height="8" rx="4" fill={color} />
      )}
    </svg>
  )
}

/**
 * Dealt taste-skill moment: `word-highlight` (moments.mjs pick --page software).
 * Illuminates each word of the live operational summary in ink as the section
 * crosses the viewport, accenting the live open-unit count, and rests fully lit
 * under prefers-reduced-motion or without JS.
 */
function WordHighlightSummary({
  availableUnits,
  totalUnits,
  verifiedSpaces,
}: {
  availableUnits: number
  totalUnits: number
  verifiedSpaces: number
}) {
  const shouldReduceMotion = useReducedMotion()
  const ref = useRef<HTMLParagraphElement>(null)
  const [litCount, setLitCount] = useState(999)

  const tokens: Array<{ text: string; strong?: boolean }> = useMemo(
    () => [
      { text: 'Across' },
      { text: `${verifiedSpaces}` },
      { text: verifiedSpaces === 1 ? 'verified Space,' : 'verified Spaces,' },
      { text: `${availableUnits}`, strong: true },
      { text: 'of', strong: true },
      { text: `${totalUnits}`, strong: true },
      { text: 'units', strong: true },
      { text: 'are' },
      { text: 'open' },
      { text: 'for' },
      { text: 'immediate' },
      { text: 'holds.' },
    ],
    [availableUnits, totalUnits, verifiedSpaces],
  )

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.9', 'center 0.45'],
  })

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    if (shouldReduceMotion) {
      setLitCount(tokens.length)
      return
    }
    setLitCount(Math.max(3, Math.round(progress * tokens.length)))
  })

  return (
    <div>
      <p ref={ref} className="wq-hs-moment">
        {tokens.map((token, idx) => {
          const isOn = shouldReduceMotion || idx < litCount
          const wordSpan = (
            <span className={cn('wq-hs-moment__word', isOn && 'is-on')}>
              {token.text}
            </span>
          )
          return (
            <span key={`${token.text}-${idx}`}>
              {token.strong ? <strong>{wordSpan}</strong> : wordSpan}
              {idx < tokens.length - 1 ? ' ' : ''}
            </span>
          )
        })}
      </p>
    </div>
  )
}

/**
 * Operational Host Analytics Suite (STORY-17, D-031, D-100):
 * Renders real Postgres occupancy, active holds, mapped units, and review averages
 * with tabular numerals, an interactive occupancy curve, a native-SVG seat-mix ring,
 * and a status-filtered Space breakdown with Framer Motion layoutId tabs.
 */
export function HostAnalyticsPanel({
  analytics,
  section = 'all',
  closingAction,
}: HostAnalyticsPanelProps) {
  const shouldReduceMotion = useReducedMotion()
  const [breakdownFilter, setBreakdownFilter] = useState<BreakdownFilter>('all')
  const [hoveredSpaceId, setHoveredSpaceId] = useState<string | null>(null)
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null)
  const [expandedSpaceIds, setExpandedSpaceIds] = useState<Record<string, boolean>>({})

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

  // Plot top 5 Spaces by utilization (then capacity) so x-axis labels never collide.
  const lineSeries = useMemo(() => {
    if (spaceMetrics.length >= 2) {
      return [...spaceMetrics]
        .sort((a, b) => {
          if (b.utilizationPercent !== a.utilizationPercent) {
            return b.utilizationPercent - a.utilizationPercent
          }
          return b.totalUnits - a.totalUnits
        })
        .slice(0, 5)
        .map((row) => ({
          id: row.spaceId,
          label: shortSpaceLabel(row.spaceName),
          fullName: row.spaceName,
          utilization: row.utilizationPercent,
          occupiedAndHeld:
            row.occupiedUnits + row.reservedUnits + row.pendingPaymentUnits,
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
        fullName: `${single.spaceName} · Total mapped`,
        utilization: 100,
        occupiedAndHeld: single.totalUnits,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-open`,
        label: 'Available',
        fullName: `${single.spaceName} · Available`,
        utilization: Math.round((single.availableUnits / totalSafe) * 100),
        occupiedAndHeld: 0,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-in-use`,
        label: 'Occupied',
        fullName: `${single.spaceName} · Occupied`,
        utilization: Math.round((single.occupiedUnits / totalSafe) * 100),
        occupiedAndHeld: single.occupiedUnits,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-held`,
        label: 'Held',
        fullName: `${single.spaceName} · Reserved or pending`,
        utilization: Math.round((held / totalSafe) * 100),
        occupiedAndHeld: held,
        open: single.availableUnits,
        total: single.totalUnits,
      },
    ]
  }, [spaceMetrics])

  const chartW = 600
  const chartH = 208
  const padL = 44
  const padR = 40
  const padT = 32
  const padB = 32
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
    coords.find((c) => c.id === hoveredSpaceId) ??
    coords.find((c) => c.id === selectedSpaceId) ??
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

  const toggleSpaceRow = (spaceId: string) => {
    setExpandedSpaceIds((prev) => ({ ...prev, [spaceId]: !prev[spaceId] }))
  }

  const filterTabs = [
    { key: 'all', label: `All (${spaceMetrics.length})` },
    { key: 'verified', label: `Verified (${analytics.verifiedSpaces})` },
    { key: 'pending', label: `Pending (${analytics.pendingSpaces})` },
    { key: 'attention', label: `Needs action (${analytics.needsActionSpaces})` },
  ] as const

  const showOverview = section === 'overview' || section === 'all'
  const showBreakdown = section === 'breakdown' || section === 'all'

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-4">
        {showOverview && (
          <>
            {/* 4-Metric Operational KPI Strip (20px icons + SVG gauges) */}
            <dl className="wq-hs-kpi-grid">
              <div className="wq-hs-kpi wq-hs-kpi--accent">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Occupancy rate</span>
                  <Activity
                    aria-hidden="true"
                    className="size-5 shrink-0 text-[#215c3f]"
                  />
                </dt>
                <dd className="wq-hs-kpi__val">{analytics.overallUtilizationPercent}%</dd>
                <dd className="m-0">
                  <KpiMeterSvg
                    ratio={analytics.overallUtilizationPercent / 100}
                    color="#215c3f"
                    track="#d8e5cb"
                    label={`${analytics.overallUtilizationPercent}% occupancy rate`}
                  />
                </dd>
                <dd className="wq-hs-kpi__meta">
                  {analytics.occupiedUnits} occupied · {analytics.availableUnits} open
                </dd>
              </div>

              <div className="wq-hs-kpi wq-hs-kpi--brass">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Reserved and held</span>
                  <Users aria-hidden="true" className="size-5 shrink-0 text-[#45360b]" />
                </dt>
                <dd className="wq-hs-kpi__val">{heldTotal}</dd>
                <dd className="m-0">
                  <KpiMeterSvg
                    ratio={heldTotal / totalUnitsSafe}
                    color="#b79248"
                    track="#efe2bc"
                    label={`${heldTotal} reserved or pending payment units`}
                  />
                </dd>
                <dd className="wq-hs-kpi__meta">
                  {analytics.reservedUnits} reserved · {analytics.pendingPaymentUnits}{' '}
                  pending payment
                </dd>
              </div>

              <div className="wq-hs-kpi">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Mapped units</span>
                  <LayoutGrid
                    aria-hidden="true"
                    className="size-5 shrink-0 text-[#215c3f]"
                  />
                </dt>
                <dd className="wq-hs-kpi__val">{analytics.totalUnits}</dd>
                <dd className="m-0">
                  <KpiMeterSvg
                    ratio={
                      analytics.totalSpaces > 0
                        ? analytics.verifiedSpaces / analytics.totalSpaces
                        : 0
                    }
                    color="#173c2d"
                    track="#e5eddc"
                    label={`${analytics.verifiedSpaces} of ${analytics.totalSpaces} Spaces verified`}
                  />
                </dd>
                <dd className="wq-hs-kpi__meta">
                  {analytics.verifiedSpaces} verified · {analytics.pendingSpaces} pending
                </dd>
              </div>

              <div className="wq-hs-kpi">
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Average rating</span>
                  <Star aria-hidden="true" className="size-5 shrink-0 text-[#215c3f]" />
                </dt>
                <dd className="wq-hs-kpi__val">
                  {analytics.averageRating !== null
                    ? `${analytics.averageRating} / 5`
                    : '—'}
                </dd>
                <dd className="m-0">
                  <KpiMeterSvg
                    ratio={
                      analytics.averageRating !== null ? analytics.averageRating / 5 : 0
                    }
                    color="#215c3f"
                    track="#e5eddc"
                    label={
                      analytics.averageRating !== null
                        ? `${analytics.averageRating} out of 5 average rating`
                        : 'No ratings yet'
                    }
                  />
                </dd>
                <dd className="wq-hs-kpi__meta">
                  {analytics.totalReviews === 1
                    ? '1 visible review'
                    : `${analytics.totalReviews} visible reviews`}
                </dd>
              </div>
            </dl>

            {/* Occupancy Line Chart + Unit State Mix Ring */}
            <div className="wq-hs-charts-grid">
              <article className="card wq-hs-panel wq-hs-chart-main flex flex-col justify-between gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                      Occupancy by Space
                    </p>
                    <p className="text-[14px] text-[#3c4d41]">
                      {activeCoord
                        ? `${activeCoord.fullName}: ${activeCoord.utilization}% (${activeCoord.occupiedAndHeld} of ${activeCoord.total} units engaged)`
                        : 'Select or hover a point to inspect unit usage.'}
                    </p>
                  </div>

                  <span className="wq-hs-status" data-tone="pending">
                    <span aria-hidden="true" className="wq-hs-status-dot" />
                    <span className="tabular-nums">
                      {analytics.activeHoldsCount}{' '}
                      {analytics.activeHoldsCount === 1 ? 'active hold' : 'active holds'}
                    </span>
                  </span>
                </div>

                {coords.length > 0 ? (
                  <div className="w-full">
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH}`}
                      role="img"
                      aria-label="Line chart of live occupancy percentage across your Spaces"
                      onMouseLeave={() => setHoveredSpaceId(null)}
                      className="h-auto max-h-48 w-full sm:max-h-52"
                    >
                      <defs>
                        <linearGradient
                          id="host-occupancy-area"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#215c3f" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="#215c3f" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>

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
                              stroke="#173c2d"
                              strokeOpacity="0.12"
                              strokeDasharray={ratio === 0 ? undefined : '4 4'}
                            />
                            <text
                              x={padL - 10}
                              y={y + 4}
                              textAnchor="end"
                              className="fill-[#3c4d41] font-mono text-[12px] tabular-nums"
                            >
                              {tickLabel}
                            </text>
                          </g>
                        )
                      })}

                      <path d={areaPath} fill="url(#host-occupancy-area)" />

                      {coords.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#215c3f"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={linePoints}
                        />
                      )}

                      {activeCoord && (
                        <line
                          x1={activeCoord.x}
                          y1={padT}
                          x2={activeCoord.x}
                          y2={padT + plotH}
                          stroke="#b79248"
                          strokeOpacity="0.7"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                      )}

                      {coords.map((pt) => {
                        const isActive = activeCoord?.id === pt.id
                        const bandLeft = Math.max(padL, pt.x - stepWidth / 2)
                        const bandRight = Math.min(chartW - padR, pt.x + stepWidth / 2)
                        const bandWidth = Math.max(32, bandRight - bandLeft)

                        return (
                          <g key={pt.id}>
                            <text
                              x={pt.x}
                              y={Math.max(16, pt.y - 12)}
                              textAnchor="middle"
                              className={cn(
                                'font-mono text-[12px] tabular-nums',
                                isActive
                                  ? 'fill-[#173c2d] font-semibold'
                                  : 'fill-[#3c4d41] font-medium',
                              )}
                            >
                              {pt.utilization}%
                            </text>

                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isActive ? 6 : 4.5}
                              fill={isActive ? '#e7cb83' : '#215c3f'}
                              stroke="#173c2d"
                              strokeWidth="2"
                            />

                            <text
                              x={pt.x}
                              y={chartH - 8}
                              textAnchor="middle"
                              className={cn(
                                'font-mono text-[12px]',
                                isActive
                                  ? 'fill-[#173c2d] font-semibold'
                                  : 'fill-[#3c4d41]',
                              )}
                            >
                              {pt.label}
                            </text>

                            <rect
                              x={bandLeft}
                              y={padT - 8}
                              width={bandWidth}
                              height={plotH + 16}
                              fill="transparent"
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredSpaceId(pt.id)}
                              onClick={() => setSelectedSpaceId(pt.id)}
                            />
                          </g>
                        )
                      })}
                    </svg>
                  </div>
                ) : (
                  <p className="text-[15px] text-[#3c4d41]">
                    Add mapped units to visualize your live occupancy rate.
                  </p>
                )}
              </article>

              {/* Unit State Mix Ring */}
              <article className="card wq-hs-panel wq-hs-chart-side flex flex-col justify-between gap-3 p-4 sm:p-5">
                <div className="space-y-0.5">
                  <p className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                    Unit state mix
                  </p>
                  <p className="text-[14px] text-[#3c4d41]">
                    Live split across all {analytics.totalUnits} mapped units.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <svg
                    viewBox="0 0 112 112"
                    role="img"
                    aria-label={`Unit state mix: ${analytics.overallUtilizationPercent}% used — ${analytics.occupiedUnits} occupied, ${heldTotal} reserved or pending payment, ${analytics.availableUnits} available`}
                    className="size-28 shrink-0 lg:size-32"
                  >
                    <g transform="rotate(-90 56 56)">
                      <circle
                        cx="56"
                        cy="56"
                        r={DONUT_RADIUS}
                        fill="none"
                        stroke="#e5eddc"
                        strokeWidth="12"
                      />
                      {analytics.occupiedUnits > 0 && (
                        <circle
                          cx="56"
                          cy="56"
                          r={DONUT_RADIUS}
                          fill="none"
                          stroke="#173c2d"
                          strokeWidth="12"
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
                          stroke="#b79248"
                          strokeWidth="12"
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
                          stroke="#215c3f"
                          strokeWidth="12"
                          strokeDasharray={`${openArc} ${DONUT_CIRCUMFERENCE}`}
                          strokeDashoffset={-(occupiedArc + heldArc)}
                        />
                      )}
                    </g>
                    <text
                      x="56"
                      y="53"
                      textAnchor="middle"
                      className="fill-[#173c2d] font-heading text-[18px] font-semibold tabular-nums"
                    >
                      {analytics.overallUtilizationPercent}%
                    </text>
                    <text
                      x="56"
                      y="70"
                      textAnchor="middle"
                      className="fill-[#3c4d41] font-sans text-[12px] font-medium"
                    >
                      used
                    </text>
                  </svg>

                  <ul className="min-w-0 flex-1 space-y-2 text-[14px]">
                    <li className="flex items-center justify-between gap-2 font-medium text-[#173c2d]">
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-[3px] bg-[#173c2d]"
                        />
                        Occupied
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {analytics.occupiedUnits}
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-2 font-medium text-[#173c2d]">
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-[3px] bg-[#b79248]"
                        />
                        Reserved / held
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {heldTotal}
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-2 font-medium text-[#173c2d]">
                      <span className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-[3px] bg-[#215c3f]"
                        />
                        Available
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {analytics.availableUnits}
                      </span>
                    </li>
                  </ul>
                </div>
              </article>
            </div>
          </>
        )}

        {/* Per-Space Status Breakdown (Flush to .wrap edges + dealt word-highlight moment) */}
        {showBreakdown && spaceMetrics.length > 0 && (
          <div className="space-y-4">
            <div className="wq-hs-section-head">
              <div className="min-w-0 space-y-1">
                <h2 id="space-breakdown-heading" className="wq-hs-section-title">
                  Space breakdown
                </h2>
                <WordHighlightSummary
                  availableUnits={analytics.availableUnits}
                  totalUnits={analytics.totalUnits}
                  verifiedSpaces={analytics.verifiedSpaces}
                />
              </div>

              <div
                role="group"
                aria-label="Filter Space breakdown by status"
                className="wq-hs-tabs"
              >
                {filterTabs.map((item) => {
                  const active = breakdownFilter === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-active={active}
                      aria-pressed={active}
                      onClick={() => setBreakdownFilter(item.key)}
                      className="wq-hs-tab"
                    >
                      {active && (
                        <motion.span
                          layoutId="host-analytics-filter-bg"
                          aria-hidden="true"
                          transition={
                            shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                          }
                          className="wq-hs-tab__bg"
                        />
                      )}
                      <span className="relative z-10 tabular-nums">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {filteredMetrics.length === 0 ? (
              <p className="rounded-[14px] border border-dashed border-[#173c2d]/22 bg-white px-4 py-8 text-center text-[15px] text-[#3c4d41]">
                No Spaces match this status filter.
              </p>
            ) : (
              <div data-ui="host-breakdown">
                <ul className="wq-hs-rows">
                  {filteredMetrics.map((row) => {
                    const badge = statusTone[row.status]
                    const reservedAll = row.reservedUnits + row.pendingPaymentUnits
                    const isRowOpen = Boolean(expandedSpaceIds[row.spaceId])

                    return (
                      <li key={row.spaceId} className="wq-hs-rows__item">
                        <div className="flex flex-col gap-1.5 py-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 sm:py-0">
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                            <span className="font-heading text-[16px] font-semibold break-words text-[#173c2d]">
                              {row.spaceName}
                            </span>
                            <span className="wq-hs-status" data-tone={badge.tone}>
                              <span aria-hidden="true" className="wq-hs-status-dot" />
                              {badge.label}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:justify-end sm:gap-4">
                            <div className="flex items-center gap-2.5">
                              <svg
                                viewBox="0 0 112 20"
                                role="img"
                                aria-label={`${row.spaceName} occupancy ${row.utilizationPercent}%`}
                                className="h-5 w-28 shrink-0"
                              >
                                <rect
                                  x="0"
                                  y="6"
                                  width="112"
                                  height="8"
                                  rx="4"
                                  fill="#e5eddc"
                                />
                                {row.utilizationPercent > 0 && (
                                  <rect
                                    x="0"
                                    y="6"
                                    width={Math.max(
                                      8,
                                      Math.round((row.utilizationPercent / 100) * 112),
                                    )}
                                    height="8"
                                    rx="4"
                                    fill="#215c3f"
                                  />
                                )}
                              </svg>
                              <span className="font-mono text-[14px] font-semibold text-[#173c2d] tabular-nums">
                                {row.utilizationPercent}%
                              </span>
                            </div>

                            <button
                              type="button"
                              aria-expanded={isRowOpen}
                              onClick={() => toggleSpaceRow(row.spaceId)}
                              className="wq-hs-action-link"
                            >
                              <span>{isRowOpen ? 'Hide units' : 'See units'}</span>
                              {isRowOpen ? (
                                <ChevronUp aria-hidden="true" className="size-4" />
                              ) : (
                                <ChevronDown aria-hidden="true" className="size-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <AnimatePresence initial={false}>
                          {isRowOpen && (
                            <motion.div
                              key={`space-row-${row.spaceId}`}
                              initial={
                                shouldReduceMotion
                                  ? { opacity: 1 }
                                  : { opacity: 0, y: -4 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
                              className="mt-3 space-y-3 pb-2"
                            >
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="rounded-[10px] border border-[#173c2d]/12 bg-white px-3 py-2.5">
                                  <p className="text-[13px] font-medium text-[#3c4d41]">
                                    Total units
                                  </p>
                                  <p className="font-mono text-[16px] font-semibold text-[#173c2d] tabular-nums">
                                    {row.totalUnits}
                                  </p>
                                </div>
                                <div className="rounded-[10px] border border-[#215c3f]/20 bg-[#eff4e8] px-3 py-2.5">
                                  <p className="text-[13px] font-medium text-[#173c2d]">
                                    Available
                                  </p>
                                  <p className="font-mono text-[16px] font-semibold text-[#215c3f] tabular-nums">
                                    {row.availableUnits}
                                  </p>
                                </div>
                                <div className="rounded-[10px] border border-[#173c2d]/12 bg-white px-3 py-2.5">
                                  <p className="text-[13px] font-medium text-[#3c4d41]">
                                    Occupied
                                  </p>
                                  <p className="font-mono text-[16px] font-semibold text-[#173c2d] tabular-nums">
                                    {row.occupiedUnits}
                                  </p>
                                </div>
                                <div className="rounded-[10px] border border-[#b79248]/30 bg-[#faf3de] px-3 py-2.5">
                                  <p className="text-[13px] font-medium text-[#45360b]">
                                    Reserved
                                  </p>
                                  <p className="font-mono text-[16px] font-semibold text-[#173c2d] tabular-nums">
                                    {reservedAll}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#3c4d41]">
                                <span className="font-mono font-medium text-[#173c2d] tabular-nums">
                                  {row.averageRating !== null
                                    ? `${row.averageRating} / 5 (${row.reviewCount} ${row.reviewCount === 1 ? 'review' : 'reviews'})`
                                    : 'No reviews yet'}
                                </span>
                                <span className="font-mono tabular-nums">
                                  {row.activeHoldsCount}{' '}
                                  {row.activeHoldsCount === 1
                                    ? 'active hold'
                                    : 'active holds'}
                                </span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-start gap-4 pt-1">
              <p className="text-[14px] text-[#3c4d41]">
                Preview how Seekers see your verified Spaces on the Metro Cebu map.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {closingAction}
                <Link href="/spaces" className="wq-hs-btn wq-hs-btn--outline">
                  <span>See public map</span>
                  <ArrowUpRight aria-hidden="true" className="size-4 text-[#215c3f]" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  )
}
