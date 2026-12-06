'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

import type { HostPortalAnalytics } from '@/lib/data/host-analytics'
import { cn } from '@/lib/utils'

interface HostAnalyticsPanelProps {
  analytics: HostPortalAnalytics
}

const STATUS_BADGE: Record<
  'verified' | 'pending' | 'rejected' | 'taken_down',
  { label: string; className: string }
> = {
  verified: {
    label: 'Verified',
    className: 'bg-[#e3efd6] text-[#173c2d]',
  },
  pending: {
    label: 'Pending',
    className: 'bg-[#f7ecc9] text-[#5a4316]',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-destructive/10 text-destructive',
  },
  taken_down: {
    label: 'Taken down',
    className: 'bg-destructive/10 text-destructive',
  },
}

/**
 * Restrained 4-metric Host telemetry strip (Operate mode, STORY-17).
 * Surfaces live occupancy, open units, active holds, and verified Space counts
 * inside a single hairline-divided panel without decorative SVG charts.
 */
export function HostAnalyticsPanel({ analytics }: HostAnalyticsPanelProps) {
  const [showBreakdown, setShowBreakdown] = useState(false)
  const spaceMetrics = useMemo(
    () =>
      Object.values(analytics.bySpaceId).sort(
        (a, b) => b.utilizationPercent - a.utilizationPercent,
      ),
    [analytics],
  )

  const heldTotal = analytics.reservedUnits + analytics.pendingPaymentUnits
  const hasMultipleSpaces = spaceMetrics.length > 1

  return (
    <section aria-label="Portfolio telemetry" className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <div className="grid grid-cols-2 divide-y divide-foreground/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">Live occupancy</p>
            <p className="mt-1.5 font-heading text-3xl font-normal tracking-[-0.03em] text-foreground tabular-nums">
              {analytics.overallUtilizationPercent}%
            </p>
            <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              {analytics.occupiedUnits + heldTotal} / {analytics.totalUnits} units in use
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">Open units</p>
            <p className="mt-1.5 font-heading text-3xl font-normal tracking-[-0.03em] text-foreground tabular-nums">
              {analytics.availableUnits}
            </p>
            <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              Ready for walk-ins or holds
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">Active holds</p>
            <p className="mt-1.5 font-heading text-3xl font-normal tracking-[-0.03em] text-foreground tabular-nums">
              {heldTotal}
            </p>
            <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              {analytics.reservedUnits} reserved · {analytics.pendingPaymentUnits} pending
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">Verified Spaces</p>
            <p className="mt-1.5 font-heading text-3xl font-normal tracking-[-0.03em] text-foreground tabular-nums">
              {analytics.verifiedSpaces}{' '}
              <span className="text-lg text-muted-foreground">
                / {analytics.totalSpaces}
              </span>
            </p>
            <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
              {analytics.pendingSpaces > 0
                ? `${analytics.pendingSpaces} pending review`
                : 'All active'}
            </p>
          </div>
        </div>

        {hasMultipleSpaces ? (
          <div className="border-t border-foreground/10 bg-surface-subtle/50 px-4 py-2 sm:px-5">
            <button
              type="button"
              aria-expanded={showBreakdown}
              onClick={() => setShowBreakdown((prev) => !prev)}
              className="inline-flex min-h-12 items-center gap-2 text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              <span>
                {showBreakdown ? 'Hide per-Space breakdown' : 'Show per-Space breakdown'}
              </span>
              {showBreakdown ? (
                <ChevronUp className="size-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-4" aria-hidden="true" />
              )}
            </button>

            {showBreakdown ? (
              <div className="mt-2 overflow-x-auto pb-2">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-foreground/10 text-xs font-medium text-muted-foreground">
                      <th className="py-2 pr-4 font-medium">Space</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 text-right font-medium">Open</th>
                      <th className="px-3 py-2 text-right font-medium">Held</th>
                      <th className="px-3 py-2 text-right font-medium">Occupied</th>
                      <th className="py-2 pl-3 text-right font-medium">Utilization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-foreground/8">
                    {spaceMetrics.map((row) => {
                      const badge = STATUS_BADGE[row.status]
                      const rowHeld = row.reservedUnits + row.pendingPaymentUnits
                      return (
                        <tr key={row.spaceId} className="text-foreground">
                          <td className="py-2.5 pr-4 font-medium wrap-anywhere">
                            {row.spaceName}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
                                badge.className,
                              )}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                            {row.availableUnits}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                            {rowHeld}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                            {row.occupiedUnits}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono text-xs font-medium tabular-nums">
                            {row.utilizationPercent}%
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
