import Link from 'next/link'
import { ArrowLeft, QrCode } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import type { SeatMapZone } from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'

import { RelativeTime } from './relative-time'

interface OccupancyHeaderProps {
  space: {
    id: string
    name: string
  }
  zones: SeatMapZone[]
}

/**
 * Server Component header for the Host occupancy management screen (STORY-12 design §3, STORY-17).
 *
 * Displays breadcrumb, Operate-mode title, occupied/total counter, freshness badge,
 * and quick links to /host and Check-in desk.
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
    <header className="space-y-4">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <li>
            <Link
              href="/host"
              className="inline-flex min-h-12 min-w-12 items-center underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              Your Spaces
            </Link>
            <span aria-hidden="true" className="ml-1">
              /
            </span>
          </li>
          <li className="wrap-anywhere text-foreground/80">
            {space.name}
            <span aria-hidden="true" className="ml-1 text-muted-foreground">
              /
            </span>
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            Occupancy
          </li>
        </ol>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] wrap-anywhere text-foreground sm:text-3xl">
            {space.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            Tap any unit on the map to update walk-in occupancy or inspect Seeker holds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/host"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 max-w-full min-w-12 gap-2 rounded-lg border-foreground/15 bg-card px-4 py-2 text-sm font-medium whitespace-normal text-foreground hover:border-primary/40 hover:bg-surface-subtle',
            )}
          >
            <ArrowLeft className="size-4 shrink-0 text-primary" aria-hidden="true" />
            Back to Spaces
          </Link>
          <Link
            href={`/host/spaces/${space.id}/check-in`}
            className={cn(
              buttonVariants({ variant: 'default' }),
              'h-auto min-h-12 max-w-full min-w-12 gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-normal',
            )}
          >
            <QrCode className="size-4 shrink-0" aria-hidden="true" />
            Check-in desk
          </Link>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-md bg-surface-subtle px-2.5 py-1 font-mono text-xs font-medium text-foreground tabular-nums">
          {occupiedUnits} / {totalUnits} units occupied
        </span>
        {latestHostUpdatedAt ? (
          <span className="inline-flex flex-wrap items-center rounded-md bg-[#e3efd6] px-2.5 py-1 font-mono text-xs font-medium text-[#173c2d]">
            Host-updated · <RelativeTime date={latestHostUpdatedAt} className="ml-1" />
          </span>
        ) : null}
      </div>
    </header>
  )
}
