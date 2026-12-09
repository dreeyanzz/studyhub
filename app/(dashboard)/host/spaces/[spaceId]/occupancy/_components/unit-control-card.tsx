'use client'

import { motion, useReducedMotion } from 'framer-motion'
import {
  Armchair,
  CheckCircle,
  Clock,
  DoorClosed,
  Hourglass,
  LogOut,
  PersonStanding,
  User,
  UserPlus,
} from 'lucide-react'

import {
  HOST_INTERACTIVE_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'
import { StayDurationTracker } from '@/components/packages/stay-duration-tracker'
import type { HostOccupiedSession } from '@/lib/data/packages'
import { tapOutcome } from '@/lib/occupancy/override'
import type { SeatMapUnit, SeatState, UnitType } from '@/lib/seat-map/grid'
import type { UnitState } from '@/lib/validation/occupancy'
import { cn } from '@/lib/utils'

import { HostStateMark } from '../../_components/host-spatial-grid'
import { RelativeTime } from './relative-time'
import { WaitWindowBadge } from './wait-window-badge'

/** Shared with the list view (`occupancy-list.tsx`), so both show a unit the same way. */
export const TYPE_CONFIG: Record<
  UnitType,
  {
    label: string
    icon: typeof Armchair
  }
> = {
  seat: { label: 'Seat', icon: Armchair },
  standing_desk: { label: 'Standing Desk', icon: PersonStanding },
  room: { label: 'Room', icon: DoorClosed },
}

/**
 * Worq light-mode seat-state badge tokens harmonized with /spaces/[spaceId]
 * (STORY-17, D-031, D-100 — zero violet/purple, zero dark: classes).
 */
export const STATE_BADGES: Record<
  SeatState,
  {
    label: string
    icon: typeof CheckCircle
    className: string
  }
> = {
  available: {
    label: 'Available',
    icon: CheckCircle,
    className: 'border-[#215c3f] bg-[#215c3f] text-[#f8f9f3]',
  },
  pending_payment: {
    label: 'Pending Payment',
    icon: Hourglass,
    className: 'border-[#b79248]/50 bg-[#faf3de] text-[#45360b]',
  },
  reserved: {
    label: 'Reserved',
    icon: Clock,
    className: 'border-[#4a6d90]/45 border-dashed bg-[#edf4f9] text-[#1b3753]',
  },
  occupied: {
    label: 'Occupied',
    icon: User,
    className: 'border-[#839185]/45 bg-[#eff2eb] text-[#3c4d41]',
  },
}

export const ACTIONS: { state: UnitState; label: string }[] = [
  { state: 'available', label: 'Available' },
  { state: 'reserved', label: 'Reserved' },
  { state: 'occupied', label: 'Occupied' },
]

/**
 * The seat state pill, "Seeker hold" badge (D-057), and wait-window timer (FR-3.3).
 * Shared with the list view (`occupancy-list.tsx`) so both render identical state badges.
 */
export function UnitStateBadges({ unit }: { unit: SeatMapUnit }) {
  const stateInfo = STATE_BADGES[unit.seatState] ?? {
    label: unit.seatState,
    icon: CheckCircle,
    className: 'border-[#173c2d]/15 bg-[#f8f9f3] text-[#173c2d]',
  }
  const StateIcon = stateInfo.icon

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 font-mono text-[13px] font-medium',
          stateInfo.className,
        )}
      >
        <StateIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{stateInfo.label}</span>
      </span>

      {unit.reservationId ? (
        <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#215c3f]/25 bg-[#eff4e8] px-2.5 py-1 font-mono text-[13px] font-medium text-[#173c2d]">
          Seeker hold
        </span>
      ) : null}

      {unit.seatState === 'reserved' && unit.waitWindowEndsAt ? (
        <WaitWindowBadge waitWindowEndsAt={unit.waitWindowEndsAt} />
      ) : null}
    </div>
  )
}

export interface UnitControlCardProps {
  unit: SeatMapUnit
  occupiedSession?: HostOccupiedSession
  isPending?: boolean
  onStateTap: (unit: SeatMapUnit, targetState: UnitState) => void | Promise<void>
  onWalkInCheckIn?: (unit: SeatMapUnit) => void
  onWalkInCheckOut?: (unit: SeatMapUnit, session: HostOccupiedSession) => void
  className?: string
}

/**
 * Unit control card displaying unit details, freshness, and one-tap occupancy controls
 * (STORY-12 design §3, STORY-17).
 *
 * Implements 48x48px touch targets (D-031), Seeker hold badge (D-057), spring tap feedback,
 * and same-state tap logic (no-op for Seeker holds, re-vouch for Host-set units).
 */
export function UnitControlCard({
  unit,
  occupiedSession,
  isPending = false,
  onStateTap,
  onWalkInCheckIn,
  onWalkInCheckOut,
  className,
}: UnitControlCardProps) {
  const shouldReduceMotion = useReducedMotion()
  const typeInfo = TYPE_CONFIG[unit.unitType] ?? {
    label: unit.unitType,
    icon: Armchair,
  }

  const isRoomWithCapacity =
    unit.unitType === 'room' && unit.capacity !== null && unit.capacity !== undefined
  const displayLabel = isRoomWithCapacity
    ? `${unit.label} (Cap: ${unit.capacity})`
    : unit.label

  const TypeIcon = typeInfo.icon

  return (
    <motion.div
      key={unit.id}
      initial={shouldReduceMotion ? false : { opacity: 0.4, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
      className={cn('wq-hs-panel grid gap-4 p-5 text-[#173c2d]', className)}
    >
      <div className="grid gap-3 rounded-[12px] bg-[#f8f9f3] p-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h3 className="font-heading text-[18px] leading-tight font-semibold tracking-tight wrap-anywhere text-[#173c2d]">
              {displayLabel}
            </h3>
            <p className="inline-flex items-center gap-1.5 text-[14px] text-[#3c4d41]">
              <TypeIcon className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              <span>{typeInfo.label}</span>
            </p>
          </div>
        </div>

        <UnitStateBadges unit={unit} />
      </div>

      {unit.seatState === 'occupied' && occupiedSession ? (
        <div className="space-y-2.5">
          {occupiedSession.source === 'walk_in' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#b79248]/45 bg-[#faf3de] px-3 py-2 text-xs text-[#45360b]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <User className="size-3.5 shrink-0 text-[#85641f]" aria-hidden="true" />
                <span>Walk-in · {occupiedSession.customerName || 'Guest'}</span>
              </span>
              {occupiedSession.notes ? (
                <span className="truncate text-[11px] text-[#45360b]/80">
                  {occupiedSession.notes}
                </span>
              ) : null}
            </div>
          ) : occupiedSession.customerName ? (
            <p className="text-xs font-medium text-[#3c4d41]">
              Seeker:{' '}
              <strong className="text-[#173c2d]">{occupiedSession.customerName}</strong>
            </p>
          ) : null}

          <StayDurationTracker
            variant="host"
            checkedInAt={occupiedSession.checkedInAt}
            packageName={occupiedSession.packageName}
            packageDurationMinutes={occupiedSession.packageDurationMinutes}
            overtimeRatePhp={occupiedSession.overtimeRatePhp}
          />

          {occupiedSession.source === 'walk_in' && onWalkInCheckOut ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onWalkInCheckOut(unit, occupiedSession)}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102b20] px-4 text-sm font-semibold text-[#e7cb83] shadow-xs transition-colors hover:bg-[#173c2d] disabled:opacity-60"
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              <span>Check Out Walk-In</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {unit.seatState === 'available' && !unit.reservationId && onWalkInCheckIn ? (
        <button
          type="button"
          disabled={isPending}
          onClick={() => onWalkInCheckIn(unit)}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102b20] px-4 text-sm font-semibold text-[#e7cb83] shadow-xs transition-colors hover:bg-[#173c2d] disabled:opacity-60"
        >
          <UserPlus className="size-4 shrink-0" aria-hidden="true" />
          <span>Check In Walk-In</span>
        </button>
      ) : null}

      <dl className="grid gap-2 text-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-[#3c4d41]">Freshness</dt>
          <dd className="font-mono text-[13px] font-medium text-pretty text-[#173c2d]">
            <span>Host-updated · </span>
            <RelativeTime date={unit.hostUpdatedAt} />
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-[#3c4d41]">Control source</dt>
          <dd className="font-mono text-[13px] font-medium text-[#173c2d]">
            {occupiedSession?.source === 'walk_in'
              ? 'Walk-in desk session'
              : unit.reservationId
                ? 'Active Seeker hold'
                : 'Host-set state'}
          </dd>
        </div>
      </dl>

      <div className="space-y-2.5">
        <p className="text-[14px] font-semibold text-[#173c2d]">Set occupancy</p>
        <div
          className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1"
          role="group"
          aria-label={`Occupancy controls for ${unit.label}`}
        >
          {ACTIONS.map(({ state, label }) => {
            const isActive = unit.seatState === state

            return (
              <motion.button
                key={state}
                type="button"
                aria-disabled={isPending ? 'true' : undefined}
                whileHover={shouldReduceMotion || isPending ? undefined : { y: -1 }}
                whileTap={shouldReduceMotion || isPending ? undefined : { scale: 0.97 }}
                transition={HOST_INTERACTIVE_SPRING}
                className={cn(
                  'wq-hs-btn w-full px-3 text-[14px]',
                  isActive ? 'wq-hs-btn--primary' : 'wq-hs-btn--outline',
                  isPending && 'opacity-65',
                )}
                onClick={() => {
                  if (isPending) return
                  if (tapOutcome(unit.reservationId, unit.seatState, state) === 'no_op') {
                    return
                  }
                  onStateTap(unit, state)
                }}
                aria-pressed={isActive}
                aria-label={`Mark ${unit.label} as ${label}`}
              >
                <HostStateMark state={state} />
                <span>{label}</span>
              </motion.button>
            )
          })}
        </div>
        {unit.reservationId ? (
          <p className="text-[13px] leading-snug text-[#3c4d41]">
            Switching a Seeker-held unit opens an override confirmation before any change
            is saved.
          </p>
        ) : null}
      </div>
    </motion.div>
  )
}
