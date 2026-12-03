'use client'

import type { MouseEvent } from 'react'
import Link from 'next/link'
import {
  Armchair,
  CheckCircle,
  Clock,
  DoorClosed,
  Hourglass,
  PersonStanding,
  User,
} from 'lucide-react'

import { FreshnessBadge } from '@/components/space/freshness-badge'
import type { SeatMapZone, SeatState, UnitType } from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'

const TYPE_CONFIG: Record<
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

const STATE_CONFIG: Record<
  SeatState,
  {
    label: string
    icon: typeof CheckCircle
    badgeClassName: string
  }
> = {
  available: {
    label: 'Available',
    icon: CheckCircle,
    badgeClassName: 'border-[#215c3f]/35 bg-[#e8f4ec] text-[#123524]',
  },
  pending_payment: {
    label: 'Pending Payment',
    icon: Hourglass,
    badgeClassName: 'border-[#b79248]/45 bg-[#faf3de] text-[#4a340c]',
  },
  reserved: {
    label: 'Reserved',
    icon: Clock,
    badgeClassName: 'border-[#2b5e8f]/35 bg-[#e7f0f8] text-[#153454]',
  },
  occupied: {
    label: 'Occupied',
    icon: User,
    badgeClassName: 'border-[#9a988b]/45 bg-[#ecebe3] text-[#2e2f28]',
  },
}

export interface SpaceUnitListProps {
  zones: SeatMapZone[]
  selectedUnitId?: string | null
  onSelectUnit?: (unitId: string, event: MouseEvent) => void
}

/**
 * Accessible list view alternative for Seat Map (SRS §3.2.2, STORY-11 TSK-11.5).
 * Grouped by Zone with hairline rows, Worq state colors (no purple), and keyboard links.
 */
export function SpaceUnitList({
  zones,
  selectedUnitId,
  onSelectUnit,
}: SpaceUnitListProps) {
  if (zones.length === 0) {
    return <p className="text-sm text-[#173c2d]">No units available in this Space.</p>
  }

  return (
    <div className="min-w-0 space-y-6" data-testid="space-unit-list">
      {zones.map((zone) => (
        <section
          key={zone.id}
          aria-labelledby={`unit-list-zone-${zone.id}`}
          className="min-w-0 space-y-2.5"
        >
          <h3
            id={`unit-list-zone-${zone.id}`}
            className="min-w-0 font-heading text-base font-semibold tracking-tight wrap-anywhere text-[#173c2d]"
          >
            {zone.name}
          </h3>

          <div className="divide-y divide-[#173c2d]/12 border-y border-[#173c2d]/14">
            {zone.units.length === 0 ? (
              <p className="py-4 text-sm text-[#173c2d]">No units in this zone.</p>
            ) : (
              zone.units.map((unit) => {
                const typeInfo = TYPE_CONFIG[unit.unitType] ?? {
                  label: unit.unitType,
                  icon: Armchair,
                }
                const stateInfo = STATE_CONFIG[unit.seatState] ?? {
                  label: unit.seatState,
                  icon: CheckCircle,
                  badgeClassName: 'border-[#173c2d]/20 bg-[#f8f9f3] text-[#173c2d]',
                }
                const TypeIcon = typeInfo.icon
                const StateIcon = stateInfo.icon

                const isSelected = selectedUnitId === unit.id

                return (
                  <div
                    key={unit.id}
                    className={cn(
                      'flex flex-col gap-3 px-3 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between',
                      isSelected ? 'bg-[#e5eddc]/75' : 'hover:bg-[#e5eddc]/35',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e5eddc] text-[#215c3f]">
                        <TypeIcon className="size-4" aria-hidden="true" />
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="min-w-0 font-semibold wrap-anywhere text-[#173c2d]">
                            {unit.label}
                          </span>
                          {unit.unitType === 'room' && unit.capacity && (
                            <span className="font-mono text-xs text-[#173c2d]/80">
                              ({unit.capacity} {unit.capacity === 1 ? 'person' : 'people'}
                              )
                            </span>
                          )}
                        </div>
                        <p className="min-w-0 text-xs wrap-anywhere text-[#173c2d]/85">
                          {typeInfo.label} · <FreshnessBadge date={unit.hostUpdatedAt} />
                        </p>
                      </div>
                    </div>

                    <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2.5 self-end sm:self-center">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-medium',
                          stateInfo.badgeClassName,
                        )}
                      >
                        <StateIcon className="size-3.5" aria-hidden="true" />
                        <span>{stateInfo.label}</span>
                      </span>

                      <Link
                        href={`?view=list&unit=${encodeURIComponent(unit.id)}`}
                        scroll={false}
                        prefetch={false}
                        onClick={
                          onSelectUnit
                            ? (event) => onSelectUnit(unit.id, event)
                            : undefined
                        }
                        className={cn(
                          'inline-flex min-h-11 min-w-12 items-center justify-center rounded-full px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#215c3f] focus-visible:ring-offset-2 focus-visible:outline-none',
                          isSelected
                            ? 'bg-[#215c3f] text-[#f8f9f3]'
                            : 'bg-[#e5eddc] text-[#173c2d] hover:bg-[#ddebcc]',
                        )}
                        aria-current={isSelected ? 'true' : undefined}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                        <span className="sr-only"> {unit.label}</span>
                      </Link>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
