import Link from 'next/link'
import { ArrowLeft, QrCode } from 'lucide-react'

import type { Database } from '@/lib/supabase/database.types'
import type { SeatMapZone } from '@/lib/seat-map/grid'

import { SpaceWorkspaceHeader } from '../../_components/space-workspace-header'
import { RelativeTime } from './relative-time'

interface OccupancyHeaderProps {
  space: {
    id: string
    name: string
    status?: Database['public']['Enums']['space_status']
  }
  zones: SeatMapZone[]
  /** The Space's first gallery photo for the header banner (getSpaceCoverUrl). */
  coverUrl?: string | null
}

/**
 * Operational command header for Host live occupancy control (STORY-12 design §3, STORY-17).
 *
 * Breadcrumb, the console's large title, the occupied count and the space-wide Host-updated
 * freshness chip, the Check-in desk action, then the section links (SpaceWorkspaceHeader). The
 * four state tiles and zone bars are gone: the seat map below them shows the same states.
 */
export function OccupancyHeader({ space, zones, coverUrl }: OccupancyHeaderProps) {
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
    <SpaceWorkspaceHeader
      spaceId={space.id}
      spaceName={space.name}
      spaceStatus={space.status}
      coverUrl={coverUrl}
      crumb="Occupancy"
      current="occupancy"
      size="console"
      titleId="occupancy-page-title"
      title={`${space.name} Occupancy`}
      meta={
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
      }
      actions={
        <>
          <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            Back to Spaces
          </Link>
          <Link
            href={`/host/spaces/${space.id}/check-in`}
            className="wq-hs-btn wq-hs-btn--primary"
          >
            <QrCode className="size-4 shrink-0" aria-hidden="true" />
            Check-in desk
          </Link>
        </>
      }
    />
  )
}
