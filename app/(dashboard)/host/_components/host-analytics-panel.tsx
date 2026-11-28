import { Activity, Building2, CheckCircle2, LayoutGrid, Star } from 'lucide-react'

import type { HostPortalAnalytics } from '@/lib/data/host-analytics'
import { cn } from '@/lib/utils'

interface HostAnalyticsPanelProps {
  analytics: HostPortalAnalytics
}

const statusTag: Record<
  'verified' | 'pending' | 'rejected' | 'taken_down',
  { label: string; className: string }
> = {
  verified: {
    label: 'Verified',
    className: 'border-primary/25 bg-accent text-primary',
  },
  pending: {
    label: 'Pending',
    className: 'border-brass-border/60 bg-brass-soft text-brass-foreground',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
  taken_down: {
    label: 'Taken down',
    className: 'border-destructive/30 bg-destructive/10 text-destructive',
  },
}

/**
 * Live raw-data Host analytics overview across all owned study hubs:
 * live unit utilization via `unit_states`, verification mix, and visible reviews.
 */
export function HostAnalyticsPanel({ analytics }: HostAnalyticsPanelProps) {
  const spaceMetrics = Object.values(analytics.bySpaceId)

  return (
    <section aria-labelledby="host-analytics-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
            Live Hub Telemetry
          </p>
          <h2
            id="host-analytics-heading"
            className="font-heading text-xl font-bold tracking-[-0.02em] wrap-anywhere text-foreground sm:text-2xl"
          >
            Study Hub Analytics &amp; Raw Occupancy
          </h2>
        </div>
        <span className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 font-mono text-xs font-semibold text-foreground shadow-2xs">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
          <span>{analytics.activeHoldsCount} active holds right now</span>
        </span>
      </div>

      {/* 4 Crisp 30%-Surface KPI Cards on #EFE1CE Canvas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex min-w-0 items-center gap-3.5 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Building2 className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Study Hubs
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {analytics.totalSpaces}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.verifiedSpaces} live · {analytics.pendingSpaces} pending
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3.5 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary">
            <LayoutGrid className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Mapped Units
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {analytics.totalUnits}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.availableUnits} open · {analytics.occupiedUnits} in use
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3.5 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Activity className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Live Occupancy
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-primary tabular-nums">
              {analytics.overallUtilizationPercent}%
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.reservedUnits + analytics.pendingPaymentUnits} reserved / held
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3.5 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brass-soft text-brass-foreground">
            <Star className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold wrap-anywhere text-muted-foreground">
              Seeker Rating
            </p>
            <p className="font-heading text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {analytics.averageRating !== null ? `${analytics.averageRating} ★` : '—'}
            </p>
            <p className="text-xs wrap-anywhere text-muted-foreground">
              {analytics.totalReviews === 1
                ? '1 verified review'
                : `${analytics.totalReviews} verified reviews`}
            </p>
          </div>
        </div>
      </div>

      {/* Raw Per-Space Data Table & Visual Utilization Split */}
      {spaceMetrics.length > 0 && (
        <div className="min-w-0 overflow-hidden rounded-3xl border border-border/80 bg-card shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-surface-subtle/80 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 text-primary" />
              <h3 className="font-heading text-sm font-bold text-foreground">
                Raw Hub Breakdown
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-sm bg-primary" />
                Occupied / Reserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-sm bg-secondary" />
                Available
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 font-mono text-[11px] tracking-wider whitespace-nowrap text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Study Hub
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Units
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Open
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Occupied
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Reserved
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Live Load
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">
                    Rating
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {spaceMetrics.map((row) => {
                  const badge = statusTag[row.status]
                  const reservedAll = row.reservedUnits + row.pendingPaymentUnits
                  return (
                    <tr
                      key={row.spaceId}
                      className="transition-colors hover:bg-surface-subtle/50"
                    >
                      <td className="px-5 py-3.5 font-semibold text-foreground">
                        {row.spaceName}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
                            badge.className,
                          )}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold whitespace-nowrap text-foreground tabular-nums">
                        {row.totalUnits}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap text-primary tabular-nums">
                        {row.availableUnits}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap text-foreground tabular-nums">
                        {row.occupiedUnits}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono whitespace-nowrap text-foreground tabular-nums">
                        {reservedAll}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div
                            aria-hidden="true"
                            className="h-2.5 w-24 shrink-0 overflow-hidden rounded-full bg-secondary"
                          >
                            <div
                              className="h-full rounded-full bg-primary transition-[width] duration-300"
                              style={{ width: `${row.utilizationPercent}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                            {row.utilizationPercent}%
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold whitespace-nowrap text-foreground tabular-nums">
                        {row.averageRating !== null
                          ? `${row.averageRating} (${row.reviewCount})`
                          : 'No reviews'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
