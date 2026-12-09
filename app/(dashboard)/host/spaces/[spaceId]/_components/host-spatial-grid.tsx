'use client'

import { useSyncExternalStore, type ReactNode } from 'react'
import { LayoutGroup, MotionConfig, motion, useReducedMotion } from 'framer-motion'

import {
  GRID_COLS,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
  getZoneColCount,
  getZoneRowCount,
  type SeatMapUnit,
  type SeatMapZone,
  type SeatState,
  type UnitType,
} from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'

import {
  HOST_INDICATOR_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'

export const HOST_STATE_ORDER: SeatState[] = [
  'available',
  'pending_payment',
  'reserved',
  'occupied',
]

export const HOST_STATE_LABELS: Record<SeatState, string> = {
  available: 'Available',
  pending_payment: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

export const HOST_TYPE_LABELS: Record<UnitType, string> = {
  seat: 'Seat',
  standing_desk: 'Standing Desk',
  room: 'Room',
}

/** Geometric state indicator harmonized with /spaces/[spaceId] (D-031, zero violet). */
export function HostStateMark({ state }: { state: SeatState }) {
  return <span aria-hidden="true" className="wq-op-mark" data-state={state} />
}

/** Stroke SVG unit type glyph harmonized with /spaces/[spaceId]. */
export function HostTypeGlyph({
  type,
  className,
}: {
  type: UnitType
  className?: string
}) {
  if (type === 'room') {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={cn('wq-op-tile__glyph', className)}
      >
        <path d="M3.5 14V2.5h9V14M2 14h12M10 8.5v.5" />
      </svg>
    )
  }
  if (type === 'standing_desk') {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={cn('wq-op-tile__glyph', className)}
      >
        <path d="M2.5 5h11M8 5v9M5 14h6" />
      </svg>
    )
  }
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={cn('wq-op-tile__glyph', className)}
    >
      <path d="M2.5 7h11M4 7v6M12 7v6M5.5 4.5h5" />
    </svg>
  )
}

/** Worq seat-state legend with distinct fill, border style, and geometric mark. */
export function HostSeatLegend({ className }: { className?: string }) {
  return (
    <ul className={cn('wq-op-legend', className)} aria-label="Seat map legend">
      {HOST_STATE_ORDER.map((state) => (
        <li key={state}>
          <span className="wq-op-legend__swatch" data-state={state} aria-hidden="true">
            <HostStateMark state={state} />
          </span>
          <span>{HOST_STATE_LABELS[state]}</span>
        </li>
      ))}
    </ul>
  )
}

const emptySubscribe = () => () => {}

/**
 * Dealt taste-skill moment: `counter-rolls` (seed c4eb00d0).
 * Displays the real figure immediately (never zeros) and plays one gentle
 * GPU-accelerated digit slide-in on client mount, respecting prefers-reduced-motion.
 */
export function RollingMetric({
  value,
  suffix = '',
  className,
}: {
  value: number
  suffix?: string
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion()
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )

  const chars = String(value).split('')

  return (
    <span className={cn('wq-op-roll', className)} data-moment-roll="true">
      {chars.map((char, idx) => (
        <motion.span
          key={`${idx}-${char}`}
          initial={shouldReduceMotion || !mounted ? false : { y: 8, opacity: 0.35 }}
          animate={{ y: 0, opacity: 1 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : {
                  ...HOST_SPRING,
                  delay: idx * 0.04,
                }
          }
          className="inline-block"
        >
          {char}
        </motion.span>
      ))}
      {suffix ? <span className="inline-block">{suffix}</span> : null}
    </span>
  )
}

/**
 * Worq spatial snap-grid unit tile harmonized with /spaces/[spaceId] (D-031, D-100).
 * Always >= 48x48px, distinct fill + border style + shape mark + text label.
 */
export function HostSeatTile({
  unit,
  className,
  interactive = false,
}: {
  unit: SeatMapUnit
  className?: string
  interactive?: boolean
}) {
  const typeLabel = HOST_TYPE_LABELS[unit.unitType] ?? unit.unitType
  const stateLabel = HOST_STATE_LABELS[unit.seatState] ?? unit.seatState
  const isRoomWithCapacity =
    unit.unitType === 'room' && unit.capacity !== null && unit.capacity !== undefined
  const displayLabel = isRoomWithCapacity
    ? `${unit.label} (${unit.capacity})`
    : unit.label

  return (
    <span
      role={interactive ? undefined : 'img'}
      aria-label={
        interactive ? undefined : `${displayLabel}, ${typeLabel}, ${stateLabel}`
      }
      data-state={unit.seatState}
      className={cn('wq-op-tile', className)}
    >
      <span className="wq-op-tile__top">
        <HostTypeGlyph type={unit.unitType} />
        <HostStateMark state={unit.seatState} />
      </span>
      <span className="wq-op-tile__label">{displayLabel}</span>
    </span>
  )
}

/**
 * Shared Host snap-grid canvas for Occupancy and Seat Map Builder (STORY-07, STORY-12, STORY-17).
 * Uses the architectural dot-grid surface, 6-column snap grid, Worq seat-state legend,
 * programmatic zone heading focus (`tabIndex={-1}`), and a Framer Motion layoutId selection ring.
 */
export function HostSnapGrid({
  zones,
  renderUnit,
  renderEmptyCell,
  renderZoneActions,
  selectedUnitId = null,
  extraRows = 0,
  extraCols = 0,
  minCols = GRID_COLS,
  showLegend = true,
  layoutGroupId = 'host-snap-grid',
  className,
}: {
  zones: SeatMapZone[]
  renderUnit?: (unit: SeatMapUnit) => ReactNode
  renderEmptyCell?: (cell: { zoneId: string; row: number; col: number }) => ReactNode
  renderZoneActions?: (zone: SeatMapZone) => ReactNode
  selectedUnitId?: string | null
  extraRows?: number
  extraCols?: number
  minCols?: number
  showLegend?: boolean
  layoutGroupId?: string
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion()
  const spareRows = Number.isInteger(extraRows) && extraRows > 0 ? extraRows : 0
  const spareCols = Number.isInteger(extraCols) && extraCols > 0 ? extraCols : 0

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id={layoutGroupId}>
        <div className={cn('wq-op-canvas', className)}>
          {showLegend ? <HostSeatLegend /> : null}

          {zones.length === 0 ? (
            <p className="text-[15px] text-[#3c4d41]">No zones in this seat map.</p>
          ) : (
            zones.map((zone) => {
              const rowCount = Math.min(
                MAX_GRID_ROWS,
                getZoneRowCount(zone.units) + spareRows,
              )
              const colCount = Math.min(
                MAX_GRID_COLS,
                getZoneColCount(zone.units, minCols) + spareCols,
              )
              const unitsByStart = new Map<string, SeatMapUnit>()
              const coveredCells = new Set<string>()

              for (const unit of zone.units) {
                if (
                  unit.row < 0 ||
                  unit.row >= MAX_GRID_ROWS ||
                  unit.col < 0 ||
                  unit.col >= MAX_GRID_COLS ||
                  !Number.isFinite(unit.row) ||
                  !Number.isFinite(unit.col)
                ) {
                  continue
                }
                const span = Math.max(1, Math.min(unit.colSpan || 1, colCount - unit.col))

                let collides = false
                for (let c = unit.col; c < unit.col + span; c++) {
                  if (coveredCells.has(`${unit.row},${c}`)) {
                    collides = true
                    break
                  }
                }
                if (collides) continue

                unitsByStart.set(`${unit.row},${unit.col}`, unit)
                for (let c = unit.col; c < unit.col + span; c++) {
                  coveredCells.add(`${unit.row},${c}`)
                }
              }

              const gridCells: ReactNode[] = []

              for (let r = 0; r < rowCount; r++) {
                for (let c = 0; c < colCount; c++) {
                  const cellKey = `${r},${c}`

                  if (unitsByStart.has(cellKey)) {
                    const unit = unitsByStart.get(cellKey)!
                    const span = Math.max(
                      1,
                      Math.min(unit.colSpan || 1, colCount - unit.col),
                    )
                    const isSelected = selectedUnitId === unit.id

                    gridCells.push(
                      <div
                        key={unit.id}
                        style={{
                          gridColumn: `${unit.col + 1} / span ${span}`,
                          gridRow: `${unit.row + 1}`,
                        }}
                        className="wq-op-cell"
                      >
                        {renderUnit ? renderUnit(unit) : <HostSeatTile unit={unit} />}
                        {isSelected ? (
                          <motion.span
                            layoutId={`${layoutGroupId}-selected-ring`}
                            aria-hidden="true"
                            className="wq-op-ring"
                            transition={
                              shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                            }
                          />
                        ) : null}
                      </div>,
                    )
                  } else if (coveredCells.has(cellKey)) {
                    continue
                  } else {
                    const emptyContent = renderEmptyCell
                      ? renderEmptyCell({ zoneId: zone.id, row: r, col: c })
                      : null

                    gridCells.push(
                      <div
                        key={`empty-${zone.id}-${r}-${c}`}
                        style={{
                          gridColumn: `${c + 1} / span 1`,
                          gridRow: `${r + 1}`,
                        }}
                        className="wq-op-cell"
                        aria-hidden={emptyContent ? undefined : true}
                      >
                        {emptyContent}
                      </div>,
                    )
                  }
                }
              }

              const freeCount = zone.units.filter(
                (u) => u.seatState === 'available',
              ).length

              return (
                <section
                  key={zone.id}
                  aria-labelledby={`zone-heading-${zone.id}`}
                  className="wq-op-zone"
                >
                  {renderZoneActions ? (
                    <div className="wq-op-zone__head">
                      <h3
                        id={`zone-heading-${zone.id}`}
                        tabIndex={-1}
                        className="wq-op-zone__title mr-auto"
                      >
                        {zone.name}
                      </h3>
                      {renderZoneActions(zone)}
                    </div>
                  ) : (
                    <div className="wq-op-zone__head">
                      <h3
                        id={`zone-heading-${zone.id}`}
                        tabIndex={-1}
                        className="wq-op-zone__title"
                      >
                        {zone.name}
                      </h3>
                      <span className="font-mono text-[13px] font-medium text-[#3c4d41] tabular-nums">
                        {freeCount} of {zone.units.length} available
                      </span>
                    </div>
                  )}

                  <div className="w-full overflow-x-auto pb-1.5">
                    <div
                      className="wq-op-grid"
                      style={{
                        gridTemplateColumns: `repeat(${colCount}, minmax(56px, 1fr))`,
                        minWidth: colCount > GRID_COLS ? `${colCount * 64}px` : undefined,
                      }}
                      role="region"
                      aria-label={`${zone.name} seat grid`}
                    >
                      {gridCells}
                    </div>
                  </div>
                </section>
              )
            })
          )}
        </div>
      </LayoutGroup>
    </MotionConfig>
  )
}
