'use client'

import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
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
  Info,
  LayoutGrid,
  Star,
  Users,
  X,
} from 'lucide-react'

import type { HostPortalAnalytics, HostSpaceMetrics } from '@/lib/data/host-analytics'
import { spaceFallbackArt } from '@/lib/space/fallback-art'
import { cn } from '@/lib/utils'

import { HOST_INDICATOR_SPRING } from './host-motion'

interface HostAnalyticsPanelProps {
  analytics: HostPortalAnalytics
  section?: 'overview' | 'breakdown' | 'all'
  closingAction?: ReactNode
  avatarUrlBySpaceId?: Record<string, string | null>
}

type BreakdownFilter = 'all' | 'verified' | 'pending' | 'attention'

type InspectCardKey =
  | 'occupancy-rate'
  | 'reserved-held'
  | 'mapped-units'
  | 'average-rating'
  | 'occupancy-by-space'
  | 'unit-state-mix'

interface InspectCardDetails {
  kicker: string
  title: string
  headline: string
  summary: string
  formula: string
  bullets: string[]
}

const INSPECT_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 30,
  mass: 0.75,
}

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

const HOST_REFRESH_INTERVAL_MS = 30_000

/**
 * A 48 x 48 px button around a tile's icon that opens the same Metric Inspector as
 * right-click, so keyboard and touch users reach it too (WCAG 2.1.1, SRS §3.2.2).
 * Negative margins keep the tile's layout as it was around the 20 px icon.
 */
function InspectTrigger({
  label,
  expanded,
  onOpen,
  children,
}: {
  label: string
  expanded: boolean
  onOpen: (trigger: HTMLButtonElement) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={`Explain ${label}`}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      onClick={(event) => onOpen(event.currentTarget)}
      className="-m-[14px] inline-grid size-[48px] shrink-0 place-items-center rounded-[10px] transition-colors hover:bg-[#173c2d]/6 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#215c3f]"
    >
      {children}
    </button>
  )
}

/**
 * Operational Host Analytics Suite (STORY-17, D-031, D-100):
 * Renders real Postgres occupancy, active holds, mapped units, and review averages
 * with tabular numerals, an interactive occupancy curve, a native-SVG seat-mix ring,
 * and a 30-second background refresh while the tab is visible and idle.
 */
export function HostAnalyticsPanel({
  analytics,
  section = 'all',
  closingAction,
  avatarUrlBySpaceId,
}: HostAnalyticsPanelProps) {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const [breakdownFilter, setBreakdownFilter] = useState<BreakdownFilter>('all')
  const [hoveredSpaceId, setHoveredSpaceId] = useState<string | null>(null)
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null)
  const [expandedSpaceIds, setExpandedSpaceIds] = useState<Record<string, boolean>>({})
  const [inspectMenu, setInspectMenu] = useState<{
    key: InspectCardKey
    x: number
    y: number
  } | null>(null)
  const inspectRef = useRef<HTMLDivElement>(null)
  const inspectCloseRef = useRef<HTMLButtonElement>(null)
  // The button that opened the inspector, so Escape and Close hand focus back to it.
  const inspectTriggerRef = useRef<HTMLButtonElement | null>(null)

  const closeInspector = () => {
    setInspectMenu(null)
    inspectTriggerRef.current?.focus({ preventScroll: true })
    inspectTriggerRef.current = null
  }

  useEffect(() => {
    if (!inspectMenu) return
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      // The trigger's own click toggles the panel; don't close it here first.
      if (inspectTriggerRef.current?.contains(target)) return
      if (inspectRef.current && !inspectRef.current.contains(target)) {
        setInspectMenu(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setInspectMenu(null)
        inspectTriggerRef.current?.focus({ preventScroll: true })
        inspectTriggerRef.current = null
      }
    }
    const handleScroll = () => setInspectMenu(null)
    // Opened from a button (keyboard or touch): move focus into the panel.
    if (inspectTriggerRef.current) inspectCloseRef.current?.focus({ preventScroll: true })
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [inspectMenu])

  const placeInspector = (key: InspectCardKey, anchorX: number, anchorY: number) => {
    const panelW = Math.min(360, window.innerWidth - 24)
    const panelH = 300
    const x = Math.max(12, Math.min(window.innerWidth - panelW - 12, anchorX + 8))
    const y = Math.max(12, Math.min(window.innerHeight - panelH - 12, anchorY + 8))
    setInspectMenu({ key, x, y })
  }

  // Right-click stays as a shortcut; the Explain buttons are the keyboard and touch path (WCAG 2.1.1).
  const openInspector = (key: InspectCardKey, event: ReactMouseEvent<HTMLElement>) => {
    event.preventDefault()
    inspectTriggerRef.current = null
    placeInspector(key, event.clientX, event.clientY)
  }

  const openInspectorFrom = (key: InspectCardKey, trigger: HTMLButtonElement) => {
    if (inspectMenu?.key === key && inspectTriggerRef.current === trigger) {
      closeInspector()
      return
    }
    const rect = trigger.getBoundingClientRect()
    inspectTriggerRef.current = trigger
    placeInspector(key, rect.left - 8, rect.bottom)
  }

  useEffect(() => {
    if (section === 'breakdown') return
    let lastRefreshAt = Date.now()

    const refreshIfSafe = () => {
      if (document.visibilityState !== 'visible') return
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return
      lastRefreshAt = Date.now()
      router.refresh()
    }

    const timer = window.setInterval(refreshIfSafe, HOST_REFRESH_INTERVAL_MS)
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastRefreshAt >= HOST_REFRESH_INTERVAL_MS
      ) {
        refreshIfSafe()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [router, section])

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
          initials: spaceFallbackArt({ id: row.spaceId, name: row.spaceName }).initials,
          avatarUrl: avatarUrlBySpaceId?.[row.spaceId] ?? null,
          isSpace: true,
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
        initials: 'MP',
        avatarUrl: null,
        isSpace: false,
        fullName: `${single.spaceName} · Total mapped`,
        utilization: 100,
        occupiedAndHeld: single.totalUnits,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-open`,
        label: 'Available',
        initials: 'AV',
        avatarUrl: null,
        isSpace: false,
        fullName: `${single.spaceName} · Available`,
        utilization: Math.round((single.availableUnits / totalSafe) * 100),
        occupiedAndHeld: 0,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-in-use`,
        label: 'Occupied',
        initials: 'OC',
        avatarUrl: null,
        isSpace: false,
        fullName: `${single.spaceName} · Occupied`,
        utilization: Math.round((single.occupiedUnits / totalSafe) * 100),
        occupiedAndHeld: single.occupiedUnits,
        open: single.availableUnits,
        total: single.totalUnits,
      },
      {
        id: `${single.spaceId}-held`,
        label: 'Held',
        initials: 'HD',
        avatarUrl: null,
        isSpace: false,
        fullName: `${single.spaceName} · Reserved or pending`,
        utilization: Math.round((held / totalSafe) * 100),
        occupiedAndHeld: held,
        open: single.availableUnits,
        total: single.totalUnits,
      },
    ]
  }, [spaceMetrics, avatarUrlBySpaceId])

  const chartW = 600
  const chartH = 224
  const padL = 44
  const padR = 40
  const padT = 32
  const padB = 48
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

  const engagedTotal =
    analytics.occupiedUnits + analytics.reservedUnits + analytics.pendingPaymentUnits
  const occupiedPct =
    analytics.totalUnits > 0
      ? Math.round((analytics.occupiedUnits / analytics.totalUnits) * 100)
      : 0
  const heldPct =
    analytics.totalUnits > 0 ? Math.round((heldTotal / analytics.totalUnits) * 100) : 0
  const availablePct =
    analytics.totalUnits > 0
      ? Math.round((analytics.availableUnits / analytics.totalUnits) * 100)
      : 0

  const inspectDetailsByKey: Record<InspectCardKey, InspectCardDetails> = {
    'occupancy-rate': {
      kicker: 'Metric inspector',
      title: 'Occupancy rate',
      headline: `${analytics.overallUtilizationPercent}% engaged`,
      summary:
        'Measures the share of your mapped units that are currently engaged — either physically occupied by a Seeker or actively held via reservation or checkout.',
      formula: `${engagedTotal} engaged ÷ ${analytics.totalUnits} mapped units = ${analytics.overallUtilizationPercent}%`,
      bullets: [
        `Occupied: ${analytics.occupiedUnits} units (${occupiedPct}%)`,
        `Reserved / pending payment: ${heldTotal} units (${heldPct}%)`,
        `Available for immediate holds: ${analytics.availableUnits} units (${availablePct}%)`,
        'Refreshes automatically from Supabase every 30 seconds.',
      ],
    },
    'reserved-held': {
      kicker: 'Metric inspector',
      title: 'Reserved and held',
      headline: `${heldTotal} active ${heldTotal === 1 ? 'hold' : 'holds'}`,
      summary:
        'Counts units locked by incoming Seekers who have either completed a paid reservation hold (waiting for front-desk QR check-in) or are mid-checkout.',
      formula: `${analytics.reservedUnits} reserved + ${analytics.pendingPaymentUnits} pending payment = ${heldTotal}`,
      bullets: [
        `Reserved (in arrival wait window): ${analytics.reservedUnits} units`,
        `Pending payment (Stripe checkout in progress): ${analytics.pendingPaymentUnits} units`,
        'Units return to Available automatically if checkout expires or the wait window lapses.',
      ],
    },
    'mapped-units': {
      kicker: 'Metric inspector',
      title: 'Mapped units',
      headline: `${analytics.totalUnits} total units`,
      summary:
        'Total bookable seats, standing desks, and whole rooms placed across the 6-column snap-grid seat maps of all your Spaces.',
      formula: `${analytics.totalSpaces} total ${analytics.totalSpaces === 1 ? 'Space' : 'Spaces'} across your Host portfolio`,
      bullets: [
        `Verified Spaces (live to Seekers): ${analytics.verifiedSpaces}`,
        `Pending verification: ${analytics.pendingSpaces}`,
        `Needs action (Rejected or Taken down): ${analytics.needsActionSpaces}`,
        'Only units inside Verified Spaces can be discovered and held by Seekers.',
      ],
    },
    'average-rating': {
      kicker: 'Metric inspector',
      title: 'Average rating',
      headline:
        analytics.averageRating !== null
          ? `${analytics.averageRating} / 5 stars`
          : 'No ratings yet',
      summary:
        'Mean star score calculated across every visible Seeker review left on your Spaces. Reviews hidden by an Administrator during moderation are excluded.',
      formula: `Across ${analytics.totalReviews} visible ${analytics.totalReviews === 1 ? 'review' : 'reviews'}`,
      bullets: [
        'Seekers can submit a review after completing a check-in at one of your Spaces.',
        'Ratings update automatically whenever new reviews are posted or moderated.',
      ],
    },
    'occupancy-by-space': {
      kicker: 'Chart inspector',
      title: 'Occupancy by Space',
      headline: `${coords.length} ${coords.length === 1 ? 'point' : 'Spaces'} plotted`,
      summary:
        'Compares live unit utilization across your top 5 busiest Spaces, ordered from highest engagement percentage on the left to lowest on the right. Each x-axis tile shows the Space logo or 2-letter monogram.',
      formula: 'Per Space: (Occupied + Reserved + Pending Payment) ÷ Total mapped units',
      bullets: coords.map(
        (pt) =>
          `${pt.fullName}: ${pt.utilization}% (${pt.occupiedAndHeld}/${pt.total} engaged, ${pt.open} open)`,
      ),
    },
    'unit-state-mix': {
      kicker: 'Chart inspector',
      title: 'Unit state mix',
      headline: `${analytics.overallUtilizationPercent}% used of ${analytics.totalUnits} units`,
      summary:
        'Proportional ring showing how all mapped units in your portfolio are currently distributed across live states.',
      formula: `${analytics.occupiedUnits} occupied + ${heldTotal} held + ${analytics.availableUnits} available = ${analytics.totalUnits}`,
      bullets: [
        `Deep pine (Occupied): ${analytics.occupiedUnits} units (${occupiedPct}%) — checked in or host-marked`,
        `Lamp brass (Reserved / held): ${heldTotal} units (${heldPct}%) — paid hold or checkout`,
        `Emerald (Available): ${analytics.availableUnits} units (${availablePct}%) — open to book now`,
      ],
    },
  }

  const activeInspect = inspectMenu ? inspectDetailsByKey[inspectMenu.key] : null

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-4">
        {showOverview && (
          <>
            {/* 4-Metric Operational KPI Strip (20px icons + SVG gauges) */}
            <dl className="wq-hs-kpi-grid">
              <div
                onContextMenu={(e) => openInspector('occupancy-rate', e)}
                className="wq-hs-kpi wq-hs-kpi--accent cursor-context-menu"
              >
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Occupancy rate</span>
                  <InspectTrigger
                    label="Occupancy rate"
                    expanded={inspectMenu?.key === 'occupancy-rate'}
                    onOpen={(el) => openInspectorFrom('occupancy-rate', el)}
                  >
                    <Activity
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[#215c3f]"
                    />
                  </InspectTrigger>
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

              <div
                onContextMenu={(e) => openInspector('reserved-held', e)}
                className="wq-hs-kpi wq-hs-kpi--brass cursor-context-menu"
              >
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Reserved and held</span>
                  <InspectTrigger
                    label="Reserved and held"
                    expanded={inspectMenu?.key === 'reserved-held'}
                    onOpen={(el) => openInspectorFrom('reserved-held', el)}
                  >
                    <Users
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[#45360b]"
                    />
                  </InspectTrigger>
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

              <div
                onContextMenu={(e) => openInspector('mapped-units', e)}
                className="wq-hs-kpi cursor-context-menu"
              >
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Mapped units</span>
                  <InspectTrigger
                    label="Mapped units"
                    expanded={inspectMenu?.key === 'mapped-units'}
                    onOpen={(el) => openInspectorFrom('mapped-units', el)}
                  >
                    <LayoutGrid
                      aria-hidden="true"
                      className="size-5 shrink-0 text-[#215c3f]"
                    />
                  </InspectTrigger>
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

              <div
                onContextMenu={(e) => openInspector('average-rating', e)}
                className="wq-hs-kpi cursor-context-menu"
              >
                <dt className="wq-hs-kpi__head">
                  <span className="wq-hs-kpi__label">Average rating</span>
                  <InspectTrigger
                    label="Average rating"
                    expanded={inspectMenu?.key === 'average-rating'}
                    onOpen={(el) => openInspectorFrom('average-rating', el)}
                  >
                    <Star aria-hidden="true" className="size-5 shrink-0 text-[#215c3f]" />
                  </InspectTrigger>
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
              <article
                onContextMenu={(e) => openInspector('occupancy-by-space', e)}
                className="group card wq-hs-panel wq-hs-chart-main flex cursor-context-menu flex-col justify-between gap-3 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <p className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                        Occupancy by Space
                      </p>
                      <InspectTrigger
                        label="Occupancy by Space"
                        expanded={inspectMenu?.key === 'occupancy-by-space'}
                        onOpen={(el) => openInspectorFrom('occupancy-by-space', el)}
                      >
                        <Info
                          aria-hidden="true"
                          className="size-4 shrink-0 text-[#215c3f]"
                        />
                      </InspectTrigger>
                    </div>
                    <p className="translate-y-1 text-[14px] text-[#3c4d41] opacity-0 transition-all duration-200 ease-out group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:translate-y-0">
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

                            {pt.isSpace ? (
                              <g>
                                <defs>
                                  <clipPath id={`space-logo-clip-${pt.id}`}>
                                    <rect
                                      x={pt.x - 15}
                                      y={padT + plotH + 12}
                                      width={30}
                                      height={30}
                                      rx={8}
                                    />
                                  </clipPath>
                                </defs>
                                <rect
                                  x={pt.x - 15}
                                  y={padT + plotH + 12}
                                  width={30}
                                  height={30}
                                  rx={8}
                                  fill={isActive ? '#215c3f' : '#e5eddc'}
                                  stroke={isActive ? '#173c2d' : 'rgba(23, 60, 45, 0.16)'}
                                  strokeWidth={isActive ? 1.75 : 1}
                                />
                                {pt.avatarUrl ? (
                                  <>
                                    <image
                                      href={pt.avatarUrl}
                                      x={pt.x - 15}
                                      y={padT + plotH + 12}
                                      width={30}
                                      height={30}
                                      preserveAspectRatio="xMidYMid slice"
                                      clipPath={`url(#space-logo-clip-${pt.id})`}
                                    />
                                    <rect
                                      x={pt.x - 15}
                                      y={padT + plotH + 12}
                                      width={30}
                                      height={30}
                                      rx={8}
                                      fill="none"
                                      stroke={
                                        isActive ? '#173c2d' : 'rgba(23, 60, 45, 0.2)'
                                      }
                                      strokeWidth={isActive ? 2 : 1}
                                    />
                                  </>
                                ) : (
                                  <text
                                    x={pt.x}
                                    y={padT + plotH + 31}
                                    textAnchor="middle"
                                    className={cn(
                                      'font-heading text-[11px] font-semibold tracking-[-0.02em]',
                                      isActive ? 'fill-[#f8f9f3]' : 'fill-[#173c2d]',
                                    )}
                                  >
                                    {pt.initials}
                                  </text>
                                )}
                              </g>
                            ) : (
                              <text
                                x={pt.x}
                                y={chartH - 12}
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
                            )}

                            <rect
                              x={bandLeft}
                              y={padT - 8}
                              width={bandWidth}
                              height={plotH + padB + 4}
                              fill="transparent"
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredSpaceId(pt.id)}
                              onClick={() => setSelectedSpaceId(pt.id)}
                            >
                              <title>{pt.fullName}</title>
                            </rect>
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
              <article
                onContextMenu={(e) => openInspector('unit-state-mix', e)}
                className="group card wq-hs-panel wq-hs-chart-side flex cursor-context-menu flex-col justify-between gap-3 p-4 sm:p-5"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                      Unit state mix
                    </p>
                    <InspectTrigger
                      label="Unit state mix"
                      expanded={inspectMenu?.key === 'unit-state-mix'}
                      onOpen={(el) => openInspectorFrom('unit-state-mix', el)}
                    >
                      <Info
                        aria-hidden="true"
                        className="size-4 shrink-0 text-[#215c3f]"
                      />
                    </InspectTrigger>
                  </div>
                  <p className="translate-y-1 text-[14px] text-[#3c4d41] opacity-0 transition-all duration-200 ease-out group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:translate-y-0">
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

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {inspectMenu && activeInspect && (
              <motion.div
                key={inspectMenu.key}
                ref={inspectRef}
                role="dialog"
                aria-label={`${activeInspect.title} explanation`}
                initial={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }
                }
                transition={shouldReduceMotion ? { duration: 0 } : INSPECT_SPRING}
                style={{
                  top: inspectMenu.y,
                  left: inspectMenu.x,
                  width: 'min(360px, calc(100vw - 24px))',
                }}
                className="fixed z-[70] overflow-hidden rounded-[16px] border border-[#173c2d]/18 bg-white text-[#173c2d] shadow-hero"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#173c2d]/12 bg-[#f8f9f3] px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-[0.04em] text-[#3c4d41] uppercase">
                      <Info aria-hidden="true" className="size-3.5 text-[#215c3f]" />
                      {activeInspect.kicker}
                    </p>
                    <p className="mt-0.5 font-heading text-[17px] leading-snug font-semibold text-[#173c2d]">
                      {activeInspect.title}
                    </p>
                    <p className="font-mono text-[12px] font-semibold text-[#215c3f] tabular-nums">
                      {activeInspect.headline}
                    </p>
                  </div>
                  <button
                    ref={inspectCloseRef}
                    type="button"
                    aria-label="Close metric explanation"
                    onClick={closeInspector}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-[#173c2d]/14 bg-white text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>

                <div className="space-y-3 px-4 py-3.5 text-[13px] leading-relaxed text-[#3c4d41]">
                  <p>{activeInspect.summary}</p>
                  <p className="rounded-[10px] border border-[#173c2d]/12 bg-[#f8f9f3] px-3 py-2 font-mono text-[12px] font-medium text-[#173c2d] tabular-nums">
                    {activeInspect.formula}
                  </p>
                  <ul className="space-y-1.5">
                    {activeInspect.bullets.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#215c3f]"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </MotionConfig>
  )
}
