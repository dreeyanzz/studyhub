import type { ReactNode } from 'react'
import {
  Armchair,
  PersonStanding,
  DoorClosed,
  CheckCircle,
  Hourglass,
  Clock,
  User,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Shared seat map legend (STORY-07, TSK-07.4, FR-3.1).
 *
 * Explains every icon and seat state in words so the interface never relies on color alone (D-031).
 * Rendered once above the zones by SeatMapGrid. Its state colors match SeatMapTile's light
 * palette, with no `dark:` variants, because the app ships light mode only (D-031).
 */
export function SeatMapLegend({
  className,
}: {
  className?: string
} = {}): ReactNode {
  return (
    <div
      role="region"
      aria-label="Seat map legend"
      className={cn(
        'rounded-2xl border border-border/80 bg-surface-subtle/85 p-3.5 text-xs text-foreground shadow-2xs',
        className,
      )}
    >
      <div className="flex flex-col gap-2.5">
        <div>
          <span className="font-semibold tracking-wide text-foreground uppercase">
            States:
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#215c3f]/35 bg-[#e8f4ec] px-2.5 py-0.5 font-medium text-[#123524]">
              <CheckCircle
                className="size-3.5 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
              <span>Available</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b79248]/45 bg-[#faf3de] px-2.5 py-0.5 font-medium text-[#4a340c]">
              <Hourglass
                className="size-3.5 shrink-0 text-[#8b6914]"
                aria-hidden="true"
              />
              <span>Pending Payment</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2b5e8f]/35 bg-[#e7f0f8] px-2.5 py-0.5 font-medium text-[#153454]">
              <Clock className="size-3.5 shrink-0 text-[#2b5e8f]" aria-hidden="true" />
              <span>Reserved</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9a988b]/45 bg-[#ecebe3] px-2.5 py-0.5 font-medium text-[#2e2f28]">
              <User className="size-3.5 shrink-0 text-[#5c5c52]" aria-hidden="true" />
              <span>Occupied</span>
            </span>
          </div>
        </div>
        <div className="border-t border-border/70 pt-2.5">
          <span className="font-semibold tracking-wide text-foreground uppercase">
            Types:
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Armchair
                className="size-3.5 shrink-0 text-foreground"
                aria-hidden="true"
              />
              <span>Seat</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PersonStanding
                className="size-3.5 shrink-0 text-foreground"
                aria-hidden="true"
              />
              <span>Standing Desk</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <DoorClosed
                className="size-3.5 shrink-0 text-foreground"
                aria-hidden="true"
              />
              <span>Room</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
