import Link from 'next/link'
import { QrCode } from 'lucide-react'

import type { SeatMapZone } from '@/lib/seat-map/grid'

import { RelativeTime } from './relative-time'

interface OccupancyHeaderProps {
  space: {
    id: string
    name: string
  }
  zones: SeatMapZone[]
}

/**
 * Tool-panel header for Host live occupancy control (STORY-12 design §3, STORY-17).
 *
 * Displays the occupied count, the space-wide Host-updated freshness chip, and the
 * Check-in desk action above the live occupancy console.
 */
export function OccupancyHeader({ space, zones }: OccupancyHeaderProps) {
  const allUnits = zones.flatMap((z) => z.units)
  const totalUnits = allUnits.length
  const occupiedUnits = allUnits.filter((u) => u.seatState === 'occupied').length

  let latestHostUpdatedAt: string | null = null
  for (const unit of allUnits) {
    if (unit.hostUpdatedAt) {
      if (
        !latestHostUpdatedAt ||
        new Date(unit.hostUpdatedAt).getTime() > new Date(latestHostUpdatedAt).getTime()
      ) {
        latestHostUpdatedAt = unit.hostUpdatedAt
      }
    }
  }

  return (
    <div className="wq-hs-section-head wq-hs-section-head--inline mb-4">
      <div className="space-y-2">
        <h2 id="occupancy-page-title" className="wq-hs-section-title">
          Live occupancy
        </h2>
        <div data-ui="occupancy-telemetry" className="wq-ws-chips">
          <span className="wq-ws-chip">
            {occupiedUnits} / {totalUnits} units occupied
          </span>
          {latestHostUpdatedAt ? (
            <span className="wq-ws-chip wq-ws-chip--fresh">
              Host-updated · <RelativeTime date={latestHostUpdatedAt} />
            </span>
          ) : (
            <span className="wq-ws-chip">No manual updates yet</span>
          )}
        </div>
      </div>

      <div className="wq-hs-header__actions">
        <Link
          href={`/host/spaces/${space.id}/check-in`}
          className="wq-hs-btn wq-hs-btn--primary"
        >
          <QrCode className="size-4 shrink-0" aria-hidden="true" />
          Check-in desk
        </Link>
      </div>
    </div>
  )
}
