'use client'

import type { MouseEvent } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'

import { FreshnessBadge } from '@/components/space/freshness-badge'
import type { SeatMapZone, SeatState, UnitType } from '@/lib/seat-map/grid'
import { useHydrated } from './use-hydrated'

const TYPE_LABELS: Record<UnitType, string> = {
  seat: 'Seat',
  standing_desk: 'Standing Desk',
  room: 'Room',
}

const STATE_LABELS: Record<SeatState, string> = {
  available: 'Available',
  pending_payment: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

export interface SpaceUnitListProps {
  zones: SeatMapZone[]
  selectedUnitId?: string | null
  onSelectUnit?: (unitId: string, event: MouseEvent) => void
}

/**
 * The seat map as a list (SRS §3.2.2, STORY-11 TSK-11.5): grouped by zone, one row per unit with
 * its label, type, capacity, state, freshness and a Select link that works before JavaScript loads.
 * The state wears the same fill and mark as its tile on the map.
 */
export function SpaceUnitList({
  zones,
  selectedUnitId,
  onSelectUnit,
}: SpaceUnitListProps) {
  // Rows slide in one after another when the list replaces the map; the server HTML is drawn in place.
  const hydrated = useHydrated()
  let order = 0

  if (zones.length === 0) {
    return <p className="muted">No units available in this Space.</p>
  }

  return (
    <div className="sp-list" data-testid="space-unit-list">
      {zones.map((zone) => (
        <section
          key={zone.id}
          aria-labelledby={`unit-list-zone-${zone.id}`}
          className="sp-list__zone"
        >
          <h3 id={`unit-list-zone-${zone.id}`} className="sp-zone-plan__name">
            {zone.name}
          </h3>
          {zone.units.length === 0 ? (
            <p className="muted">No units in this zone.</p>
          ) : (
            <ul className="sp-list__rows">
              {zone.units.map((unit) => {
                const isSelected = selectedUnitId === unit.id
                const delay = Math.min(order++ * 0.03, 0.45)
                return (
                  <motion.li
                    key={unit.id}
                    className="sp-list__row"
                    data-selected={isSelected ? 'true' : undefined}
                    initial={hydrated ? { opacity: 0, x: -12 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30, delay }}
                  >
                    <div className="sp-list__unit">
                      <span className="sp-list__label">
                        {unit.label}
                        {unit.unitType === 'room' && unit.capacity ? (
                          <span className="muted">
                            {' '}
                            ({unit.capacity} {unit.capacity === 1 ? 'person' : 'people'})
                          </span>
                        ) : null}
                      </span>
                      <span className="sp-list__meta">
                        {TYPE_LABELS[unit.unitType] ?? unit.unitType} ·{' '}
                        <FreshnessBadge date={unit.hostUpdatedAt} />
                      </span>
                    </div>
                    <span className="sp-ticket__state" data-state={unit.seatState}>
                      <span
                        aria-hidden="true"
                        className="sp-mark"
                        data-state={unit.seatState}
                      />
                      {STATE_LABELS[unit.seatState] ?? unit.seatState}
                    </span>
                    <Link
                      href={`?view=list&unit=${encodeURIComponent(unit.id)}`}
                      scroll={false}
                      prefetch={false}
                      onClick={
                        onSelectUnit ? (event) => onSelectUnit(unit.id, event) : undefined
                      }
                      className={isSelected ? 'btn btn--primary' : 'btn btn--secondary'}
                      aria-current={isSelected ? 'true' : undefined}
                    >
                      {isSelected ? 'Selected' : 'Select'}
                      <span className="sr-only"> {unit.label}</span>
                    </Link>
                  </motion.li>
                )
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
