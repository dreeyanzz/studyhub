'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Armchair } from 'lucide-react'

import { HOST_INTERACTIVE_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import { StayDurationTracker } from '@/components/packages/stay-duration-tracker'
import type { HostOccupiedSession } from '@/lib/data/packages'
import { tapOutcome } from '@/lib/occupancy/override'
import type { SeatMapUnit, SeatMapZone } from '@/lib/seat-map/grid'
import type { UnitState } from '@/lib/validation/occupancy'
import { cn } from '@/lib/utils'

import { HostStateMark } from '../../_components/host-spatial-grid'
import { RelativeTime } from './relative-time'
import { ACTIONS, TYPE_CONFIG, UnitStateBadges } from './unit-control-card'

export interface OccupancyListProps {
  zones: SeatMapZone[]
  occupiedSessions?: Record<string, HostOccupiedSession>
  isPending?: boolean
  onStateTap: (unit: SeatMapUnit, targetState: UnitState) => void | Promise<void>
}

type PillsProps = Pick<OccupancyListProps, 'isPending' | 'onStateTap'> & {
  unit: SeatMapUnit
}

/** The three one-tap 48px state controls for a unit (design §3, D-031, D-050, D-051). */
function OccupancyPills({ unit, isPending = false, onStateTap }: PillsProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div
      className="flex flex-wrap gap-2"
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
              'wq-hs-btn px-3.5 text-[14px]',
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
  )
}

/**
 * Accessible list view of all units across zones (STORY-12 design §3, STORY-17, D-031).
 *
 * Switches via container query (`@2xl`) between single-column cards on narrow viewports
 * and a crisp Worq hairline table on wider screens so there is zero sideways scroll.
 */
export function OccupancyList({
  zones,
  occupiedSessions = {},
  isPending = false,
  onStateTap,
}: OccupancyListProps) {
  const rows = zones.flatMap((zone) =>
    zone.units.map((unit) => {
      const typeInfo = TYPE_CONFIG[unit.unitType] ?? {
        label: unit.unitType,
        icon: Armchair,
      }
      const isRoomWithCapacity =
        unit.unitType === 'room' && unit.capacity !== null && unit.capacity !== undefined
      return {
        unit,
        zoneName: zone.name,
        typeInfo,
        displayLabel: isRoomWithCapacity
          ? `${unit.label} (${unit.capacity})`
          : unit.label,
      }
    }),
  )

  if (rows.length === 0) {
    return (
      <div className="wq-hs-panel p-8 text-center text-[15px] text-[#3c4d41]">
        No units available in this Space.
      </div>
    )
  }

  return (
    <div className="@container">
      {/* Narrow viewports: one Worq card per unit */}
      <ul aria-label="Units" className="m-0 list-none space-y-3 p-0 @2xl:hidden">
        {rows.map(({ unit, zoneName, typeInfo, displayLabel }) => {
          const TypeIcon = typeInfo.icon
          return (
            <li key={unit.id} className="wq-hs-panel space-y-3 p-4 text-[#173c2d]">
              <div>
                <h3 className="font-heading text-[18px] font-semibold wrap-anywhere text-[#173c2d]">
                  {displayLabel}
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#3c4d41]">
                  <span>{zoneName}</span>
                  <span className="inline-flex items-center gap-1">
                    <TypeIcon className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                    {typeInfo.label}
                  </span>
                </p>
              </div>
              <UnitStateBadges unit={unit} />
              {unit.seatState === 'occupied' && occupiedSessions[unit.id] ? (
                <StayDurationTracker
                  variant="host"
                  checkedInAt={occupiedSessions[unit.id]!.checkedInAt}
                  packageName={occupiedSessions[unit.id]!.packageName}
                  packageDurationMinutes={
                    occupiedSessions[unit.id]!.packageDurationMinutes
                  }
                  overtimeRatePhp={occupiedSessions[unit.id]!.overtimeRatePhp}
                />
              ) : null}
              <p className="font-mono text-[13px] text-[#3c4d41]">
                Host-updated · <RelativeTime date={unit.hostUpdatedAt} />
              </p>
              <OccupancyPills unit={unit} isPending={isPending} onStateTap={onStateTap} />
            </li>
          )
        })}
      </ul>

      {/* Wide viewports: crisp Worq table */}
      <div className="wq-op-table-wrap hidden @2xl:block">
        <table className="wq-op-table">
          <thead>
            <tr>
              <th scope="col">Unit</th>
              <th scope="col">Zone / Type</th>
              <th scope="col">State</th>
              <th scope="col">Freshness</th>
              <th scope="col">Set occupancy</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ unit, zoneName, typeInfo, displayLabel }) => {
              const TypeIcon = typeInfo.icon
              return (
                <tr key={unit.id}>
                  <th scope="row" className="wrap-anywhere">
                    {displayLabel}
                  </th>
                  <td>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[13px] font-medium text-[#3c4d41]">
                        {zoneName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[13px] text-[#173c2d]">
                        <TypeIcon
                          className="size-3.5 text-[#215c3f]"
                          aria-hidden="true"
                        />
                        {typeInfo.label}
                      </span>
                    </div>
                  </td>
                  <td>
                    <UnitStateBadges unit={unit} />
                  </td>
                  <td className="font-mono text-[13px] text-[#3c4d41]">
                    <RelativeTime date={unit.hostUpdatedAt} />
                  </td>
                  <td>
                    <OccupancyPills
                      unit={unit}
                      isPending={isPending}
                      onStateTap={onStateTap}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
