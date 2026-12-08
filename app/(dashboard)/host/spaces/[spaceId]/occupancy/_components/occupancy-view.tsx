'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'framer-motion'
import { AlertCircle, CheckCircle2, LayoutGrid, List, RefreshCw, X } from 'lucide-react'

import {
  HOST_INDICATOR_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type { HostOccupiedSession, SpacePackage } from '@/lib/data/packages'
import { DEFAULT_OVERTIME_RATE_PHP, formatDurationCompact } from '@/lib/packages/overtime'
import { tapOutcome, toSetUnitStateInput } from '@/lib/occupancy/override'
import type { SeatMapUnit, SeatMapZone } from '@/lib/seat-map/grid'
import type { ExpectedReservationStatus, UnitState } from '@/lib/validation/occupancy'
import { cn } from '@/lib/utils'

import { HostSeatTile, HostSnapGrid } from '../../_components/host-spatial-grid'
import { WorkspaceWindow } from '../../_components/workspace-window'
import { checkInWalkInAction, checkOutWalkInAction, setUnitStateAction } from '../actions'
import { OccupancyList } from './occupancy-list'
import { OverrideWarningDialog } from './override-warning-dialog'
import { UnitControlCard } from './unit-control-card'
import { WalkInCheckInDialog } from './walk-in-check-in-dialog'
import { WalkInCheckOutDialog } from './walk-in-check-out-dialog'

export interface OccupancyViewProps {
  space: {
    id: string
    name: string
  }
  initialZones: SeatMapZone[]
  occupiedSessions?: Record<string, HostOccupiedSession>
  packages?: SpacePackage[]
  overtimeRatePhp?: number
  allowsOpenTime?: boolean
  openTimeRatePhp?: number | null
}

const AUTO_REFRESH_MS = 30_000
const MIN_FOCUS_REFRESH_GAP_MS = 5_000

/**
 * Client Component state holder for Host occupancy console (STORY-12 design §3, STORY-17, D-031).
 *
 * Toggles between the harmonized Worq snap-grid Seat Map View and accessible List View
 * using a Framer Motion layoutId pill, manages unit selection with a gliding selection ring,
 * dispatches occupancy updates via setUnitStateAction, and refreshes on focus / 30s interval.
 */
export function OccupancyView({
  space,
  initialZones,
  occupiedSessions = {},
  packages = [],
  overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
  allowsOpenTime = false,
  openTimeRatePhp = null,
}: OccupancyViewProps) {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const [isPending, startTransition] = useTransition()
  const [isRefreshing, startRefreshTransition] = useTransition()
  const lastRefreshRef = useRef(0)
  const [viewMode, setViewMode] = useState<'seat_map' | 'list'>('seat_map')
  const [error, setError] = useState<string | null>(null)
  const [canRefresh, setCanRefresh] = useState(false)
  const [pendingOverride, setPendingOverride] = useState<{
    unit: SeatMapUnit
    targetState: UnitState
  } | null>(null)
  const [walkInCheckInUnit, setWalkInCheckInUnit] = useState<SeatMapUnit | null>(null)
  const [walkInCheckOutTarget, setWalkInCheckOutTarget] = useState<{
    unitLabel: string
    session: HostOccupiedSession
  } | null>(null)
  const [walkInDialogError, setWalkInDialogError] = useState<string | null>(null)
  const [deskNotice, setDeskNotice] = useState<{
    tone: 'emerald' | 'terracotta'
    title: string
    detail: string
  } | null>(null)

  useEffect(() => {
    const triggerRefresh = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (now - lastRefreshRef.current < MIN_FOCUS_REFRESH_GAP_MS) return
      lastRefreshRef.current = now
      startRefreshTransition(() => {
        router.refresh()
      })
    }

    window.addEventListener('focus', triggerRefresh)
    document.addEventListener('visibilitychange', triggerRefresh)
    const timer = setInterval(triggerRefresh, AUTO_REFRESH_MS)

    return () => {
      window.removeEventListener('focus', triggerRefresh)
      document.removeEventListener('visibilitychange', triggerRefresh)
      clearInterval(timer)
    }
  }, [router])

  const allUnits = initialZones.flatMap((z) => z.units)
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(
    allUnits[0]?.id ?? null,
  )

  const selectedUnit =
    allUnits.find((u) => u.id === selectedUnitId) ?? allUnits[0] ?? null

  const executeStateUpdate = (
    unit: SeatMapUnit,
    targetState: UnitState,
    isOverride?: boolean,
  ) => {
    startTransition(async () => {
      try {
        const payload = toSetUnitStateInput(unit, targetState, {
          override: isOverride,
        })
        const result = await setUnitStateAction(space.id, payload)

        if (!result.success) {
          setError(result.error)
          setCanRefresh(result.canRefresh)
        } else {
          router.refresh()
        }
      } catch {
        setError('We could not save that change. Check your connection and try again.')
        setCanRefresh(false)
      } finally {
        setPendingOverride(null)
      }
    })
  }

  const handleStateTap = (unit: SeatMapUnit, targetState: UnitState) => {
    const activeWalkIn = occupiedSessions[unit.id]
    if (
      activeWalkIn &&
      activeWalkIn.source === 'walk_in' &&
      unit.seatState === 'occupied' &&
      targetState === 'available'
    ) {
      setWalkInDialogError(null)
      setWalkInCheckOutTarget({ unitLabel: unit.label, session: activeWalkIn })
      return
    }

    const outcome = tapOutcome(unit.reservationId, unit.seatState, targetState)

    if (outcome === 'no_op') {
      return
    }

    setError(null)
    setCanRefresh(false)

    if (outcome === 'confirm_override') {
      setPendingOverride({ unit, targetState })
      return
    }

    executeStateUpdate(unit, targetState)
  }

  const handleWalkInCheckInSubmit = (payload: {
    unitId: string
    customerName: string
    packageId: string | null
    notes: string | null
  }) => {
    setWalkInDialogError(null)
    startTransition(async () => {
      try {
        const result = await checkInWalkInAction(space.id, {
          unitId: payload.unitId,
          customerName: payload.customerName,
          packageId: payload.packageId ?? null,
          notes: payload.notes ?? null,
        })
        if (!result.success) {
          setWalkInDialogError(result.error)
          if (result.canRefresh) router.refresh()
          return
        }
        setWalkInCheckInUnit(null)
        setDeskNotice({
          tone: 'emerald',
          title: `Checked in ${result.customerName} at Unit ${result.unitLabel}`,
          detail: 'Seat is now marked Occupied and the live stay timer is running.',
        })
        router.refresh()
      } catch {
        setWalkInDialogError('Connection error while checking in walk-in. Please retry.')
      }
    })
  }

  const handleWalkInCheckOutConfirm = (sessionId: string) => {
    setWalkInDialogError(null)
    startTransition(async () => {
      try {
        const result = await checkOutWalkInAction(space.id, sessionId)
        if (!result.success) {
          setWalkInDialogError(result.error)
          if (result.canRefresh) router.refresh()
          return
        }
        setWalkInCheckOutTarget(null)
        const { receipt } = result
        const hasOvertime = receipt.overtimeFeePhp > 0
        const hasOpenTimeFee = receipt.openTimeFeePhp > 0
        setDeskNotice({
          tone: hasOvertime ? 'terracotta' : 'emerald',
          title: `Checked out ${receipt.customerName} from Unit ${receipt.unitLabel}`,
          detail: hasOvertime
            ? `Seat released · Stayed ${formatDurationCompact(receipt.elapsedMinutes)} (+${formatDurationCompact(receipt.overtimeMinutes)} overtime · ₱${receipt.overtimeFeePhp.toLocaleString()} collected).`
            : hasOpenTimeFee
              ? `Seat released · Open-time stay ${formatDurationCompact(receipt.elapsedMinutes)} · ₱${receipt.openTimeFeePhp.toLocaleString()} collected.`
              : `Seat released · Stayed ${formatDurationCompact(receipt.elapsedMinutes)} · On time (₱0 overtime).`,
        })
        router.refresh()
      } catch {
        setWalkInDialogError('Connection error while checking out walk-in. Please retry.')
      }
    })
  }

  if (initialZones.length === 0 || allUnits.length === 0) {
    return (
      <div className="wq-hs-panel grid justify-items-center gap-4 p-10 text-center">
        <p className="text-[16px] text-[#3c4d41]">
          No units yet. Set up your seat map first.
        </p>
        <Link
          href={`/host/spaces/${space.id}/seat-map`}
          className="wq-hs-btn wq-hs-btn--primary"
        >
          Set up seat map
        </Link>
      </div>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* The seat map and its controls in an app window, as in Luke's #496: view switch and Refresh
          in the bar, the map on a sage stage, the selected unit's controls in a panel at the right. */}
      <WorkspaceWindow
        here={space.name}
        bodyClassName="wq-ws-window__body--flush grid gap-0"
        tools={
          <>
            <LayoutGroup id="occupancy-view-switch">
              <div role="group" aria-label="View mode toggle" className="wq-op-switch">
                <button
                  type="button"
                  data-active={viewMode === 'seat_map' ? 'true' : undefined}
                  aria-pressed={viewMode === 'seat_map'}
                  onClick={() => setViewMode('seat_map')}
                  className="wq-op-switch__opt"
                >
                  {viewMode === 'seat_map' ? (
                    <motion.span
                      layoutId="occupancy-view-pill"
                      aria-hidden="true"
                      className="wq-op-switch__pill"
                      transition={
                        shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                      }
                    />
                  ) : null}
                  <LayoutGrid
                    className="relative z-10 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">Seat Map View</span>
                </button>

                <button
                  type="button"
                  data-active={viewMode === 'list' ? 'true' : undefined}
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className="wq-op-switch__opt"
                >
                  {viewMode === 'list' ? (
                    <motion.span
                      layoutId="occupancy-view-pill"
                      aria-hidden="true"
                      className="wq-op-switch__pill"
                      transition={
                        shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                      }
                    />
                  ) : null}
                  <List className="relative z-10 size-4 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">List View</span>
                </button>
              </div>
            </LayoutGroup>

            <button
              type="button"
              aria-busy={isRefreshing}
              className="wq-hs-btn wq-hs-btn--outline"
              onClick={() => {
                lastRefreshRef.current = Date.now()
                startRefreshTransition(() => {
                  router.refresh()
                })
              }}
            >
              <RefreshCw
                className={cn(
                  'size-4 shrink-0 text-[#215c3f]',
                  isRefreshing && 'animate-spin motion-reduce:animate-none',
                )}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
            </button>
          </>
        }
      >
        {/* Refusal / Network Error Alert */}
        <AnimatePresence>
          {error ? (
            <motion.div
              key="occupancy-error"
              initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={HOST_SPRING}
            >
              <Alert
                variant="destructive"
                role="alert"
                className="m-4 flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#ad2929]/45 bg-[#fdf3f2] px-4 py-3 text-[#7a1a12] shadow-none"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle
                    className="size-4 shrink-0 text-[#9e241b]"
                    aria-hidden="true"
                  />
                  <AlertDescription className="text-[15px] font-medium text-[#7a1a12]">
                    {error}
                  </AlertDescription>
                </div>
                {canRefresh ? (
                  <button
                    type="button"
                    className="wq-hs-btn wq-hs-btn--outline"
                    onClick={() => {
                      setError(null)
                      setCanRefresh(false)
                      router.refresh()
                    }}
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Refresh
                  </button>
                ) : null}
              </Alert>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Main View Area — mounts immediately on view switch so keyboard Tab enters List View on the next keystroke (D-031) */}
        {deskNotice ? (
          <div
            role="status"
            className={`mx-4 mt-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm sm:mx-5 ${
              deskNotice.tone === 'terracotta'
                ? 'border-[#7a1a12]/30 bg-[#fdf3f2] text-[#7a1a12]'
                : 'border-[#215c3f]/30 bg-[#eff4e8] text-[#102b20]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className={`mt-0.5 size-4 shrink-0 ${
                  deskNotice.tone === 'terracotta' ? 'text-[#7a1a12]' : 'text-[#215c3f]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">{deskNotice.title}</p>
                <p className="mt-0.5 text-xs opacity-85">{deskNotice.detail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDeskNotice(null)}
              aria-label="Dismiss front desk notice"
              className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#102b20]/10"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : null}

        {viewMode === 'seat_map' ? (
          <motion.div
            key="seat-map-panel"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={HOST_SPRING}
            className="wq-op-console wq-op-console--window"
          >
            <div data-ui="occupancy-map" className="wq-ws-stage wq-ws-stage--flush">
              <HostSnapGrid
                zones={initialZones}
                selectedUnitId={selectedUnit?.id ?? null}
                layoutGroupId="host-occupancy-grid"
                renderUnit={(unit) => {
                  const isSelected = selectedUnit?.id === unit.id
                  return (
                    <button
                      type="button"
                      onClick={() => setSelectedUnitId(unit.id)}
                      className="flex h-full w-full rounded-[8px] p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                      aria-label={`Select ${unit.label} (${unit.seatState.replace('_', ' ')}) to manage occupancy`}
                      aria-pressed={isSelected}
                    >
                      <HostSeatTile unit={unit} interactive className="h-full w-full" />
                    </button>
                  )
                }}
              />
            </div>

            <aside
              aria-label="Selected unit control"
              data-ui="occupancy-inspector"
              className="space-y-2.5"
            >
              <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
                Selected Unit Control
              </p>
              {selectedUnit ? (
                <UnitControlCard
                  unit={selectedUnit}
                  occupiedSession={occupiedSessions[selectedUnit.id]}
                  isPending={isPending}
                  onStateTap={handleStateTap}
                  onWalkInCheckIn={(u) => {
                    setWalkInDialogError(null)
                    setWalkInCheckInUnit(u)
                  }}
                  onWalkInCheckOut={(u, session) => {
                    setWalkInDialogError(null)
                    setWalkInCheckOutTarget({ unitLabel: u.label, session })
                  }}
                />
              ) : (
                <div className="wq-hs-panel p-4 text-center text-[15px] text-[#3c4d41] sm:p-6">
                  Select a unit to set its occupancy.
                </div>
              )}
            </aside>
          </motion.div>
        ) : (
          <motion.div
            key="list-panel"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={HOST_SPRING}
            className="p-4 sm:p-5"
          >
            <OccupancyList
              zones={initialZones}
              occupiedSessions={occupiedSessions}
              isPending={isPending}
              onStateTap={handleStateTap}
              onWalkInCheckIn={(u) => {
                setWalkInDialogError(null)
                setWalkInCheckInUnit(u)
              }}
              onWalkInCheckOut={(u, session) => {
                setWalkInDialogError(null)
                setWalkInCheckOutTarget({ unitLabel: u.label, session })
              }}
            />
          </motion.div>
        )}
      </WorkspaceWindow>

      {viewMode === 'seat_map' && selectedUnit ? (
        <div
          data-ui="occupancy-mobile-bar"
          className="sticky bottom-3 z-20 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#173c2d]/18 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur-xs sm:px-4 sm:py-3 lg:hidden"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-heading text-[15px] font-semibold wrap-anywhere text-[#173c2d]">
                Unit {selectedUnit.label}
              </p>
              {selectedUnit.reservationId ? (
                <span className="inline-flex items-center rounded-full border border-[#4c7499]/35 bg-[#edf4f9] px-2.5 py-0.5 text-[12px] font-semibold text-[#234361]">
                  Seeker hold
                </span>
              ) : null}
            </div>
            <p className="text-[12px] text-[#3c4d41] capitalize">
              {selectedUnit.seatState.replace('_', ' ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isPending || selectedUnit.seatState === 'available'}
              onClick={() => handleStateTap(selectedUnit, 'available')}
              className="inline-flex min-h-12 items-center rounded-[10px] border border-[#215c3f]/30 bg-[#eff4e8] px-3 text-[13px] font-semibold text-[#173c2d] disabled:opacity-50"
            >
              Available
            </button>
            <button
              type="button"
              disabled={isPending || selectedUnit.seatState === 'reserved'}
              onClick={() => handleStateTap(selectedUnit, 'reserved')}
              className="inline-flex min-h-12 items-center rounded-[10px] border border-[#4c7499]/35 bg-[#edf4f9] px-3 text-[13px] font-semibold text-[#234361] disabled:opacity-50"
            >
              Reserved
            </button>
            <button
              type="button"
              disabled={isPending || selectedUnit.seatState === 'occupied'}
              onClick={() => handleStateTap(selectedUnit, 'occupied')}
              className="inline-flex min-h-12 items-center rounded-[10px] bg-[#215c3f] px-3 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              Occupied
            </button>
          </div>
        </div>
      ) : null}

      {pendingOverride ? (
        <OverrideWarningDialog
          open={true}
          onOpenChange={(open) => {
            if (!open && !isPending) {
              setPendingOverride(null)
            }
          }}
          unitLabel={pendingOverride.unit.label}
          currentStatus={pendingOverride.unit.seatState as ExpectedReservationStatus}
          targetState={pendingOverride.targetState}
          isSubmitting={isPending}
          onConfirm={() => {
            executeStateUpdate(pendingOverride.unit, pendingOverride.targetState, true)
          }}
        />
      ) : null}

      <WalkInCheckInDialog
        key={walkInCheckInUnit?.id ?? 'walkin-closed'}
        open={Boolean(walkInCheckInUnit)}
        onOpenChange={(open) => {
          if (!open) setWalkInCheckInUnit(null)
        }}
        spaceId={space.id}
        unit={walkInCheckInUnit}
        packages={packages}
        overtimeRatePhp={overtimeRatePhp}
        allowsOpenTime={allowsOpenTime}
        openTimeRatePhp={openTimeRatePhp}
        isSubmitting={isPending}
        errorMessage={walkInDialogError}
        onSubmit={handleWalkInCheckInSubmit}
      />

      <WalkInCheckOutDialog
        open={Boolean(walkInCheckOutTarget)}
        onOpenChange={(open) => {
          if (!open) setWalkInCheckOutTarget(null)
        }}
        unitLabel={walkInCheckOutTarget?.unitLabel ?? null}
        session={walkInCheckOutTarget?.session ?? null}
        isSubmitting={isPending}
        errorMessage={walkInDialogError}
        onConfirm={handleWalkInCheckOutConfirm}
      />
    </MotionConfig>
  )
}
