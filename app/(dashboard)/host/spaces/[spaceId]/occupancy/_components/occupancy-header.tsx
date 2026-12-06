import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Clock, Hourglass, QrCode, User } from 'lucide-react'

import type { SeatMapZone } from '@/lib/seat-map/grid'

import { RollingMetric } from '../../_components/host-spatial-grid'
import { RelativeTime } from './relative-time'

interface OccupancyHeaderProps {
  space: {
    id: string
    name: string
  }
  zones: SeatMapZone[]
}

/**
 * Operational command header for Host live occupancy control (STORY-12 design §3, STORY-17).
 *
 * Displays Space breadcrumb, primary Check-in desk CTA, live tabular counts across all
 * four seat states with inline SVG indicators and the dealt `counter-rolls` moment,
 * live utilization chart visual, and space-wide Host-updated freshness timestamp.
 */
export function OccupancyHeader({ space, zones }: OccupancyHeaderProps) {
  const allUnits = zones.flatMap((z) => z.units)
  const totalUnits = allUnits.length
  const availableUnits = allUnits.filter((u) => u.seatState === 'available').length
  const pendingUnits = allUnits.filter((u) => u.seatState === 'pending_payment').length
  const reservedUnits = allUnits.filter((u) => u.seatState === 'reserved').length
  const occupiedUnits = allUnits.filter((u) => u.seatState === 'occupied').length

  const occupiedPct = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0
  const availablePct =
    totalUnits > 0 ? Math.round((availableUnits / totalUnits) * 100) : 0
  const reservedPct = totalUnits > 0 ? Math.round((reservedUnits / totalUnits) * 100) : 0
  const pendingPct = totalUnits > 0 ? Math.round((pendingUnits / totalUnits) * 100) : 0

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
    <header className="grid min-w-0 gap-3.5">
      <nav aria-label="Breadcrumb">
        <ol className="wq-op-crumb">
          <li>
            <Link href="/host/spaces" className="wq-op-crumb__link">
              Your Spaces
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li className="px-1 wrap-anywhere">{space.name}</li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="px-1 font-medium text-[#173c2d]">
            Occupancy
          </li>
        </ol>
      </nav>

      <div className="wq-hs-header">
        <div className="wq-hs-header__main">
          <p className="wq-hs-kicker">Front-desk occupancy console</p>
          <h1 id="occupancy-page-title" className="wq-hs-title">
            {space.name} Occupancy
          </h1>
          <p className="wq-hs-lead">
            Tap a unit to update it. {occupiedUnits} / {totalUnits} units occupied across{' '}
            {zones.length} {zones.length === 1 ? 'zone' : 'zones'}.
          </p>
        </div>

        <div className="wq-hs-header__actions">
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
        </div>
      </div>

      {/* 4-state operational KPI strip + visual distribution panel */}
      <div data-ui="occupancy-telemetry" className="grid min-w-0 gap-3.5">
        <dl className="wq-hs-kpi-grid" aria-label="Unit state summary">
          <div className="wq-hs-kpi wq-hs-kpi--accent">
            <dt className="wq-hs-kpi__head">
              <span className="wq-hs-kpi__label">Available</span>
              <CheckCircle2
                className="size-4 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
            </dt>
            <dd className="wq-hs-kpi__val">
              <RollingMetric value={availableUnits} />
            </dd>
            <dd className="wq-hs-kpi__meta">
              {availablePct}% of {totalUnits} open for holds
            </dd>
          </div>

          <div className="wq-hs-kpi wq-hs-kpi--brass">
            <dt className="wq-hs-kpi__head">
              <span className="wq-hs-kpi__label">Pending Payment</span>
              <Hourglass className="size-4 shrink-0 text-[#8c691c]" aria-hidden="true" />
            </dt>
            <dd className="wq-hs-kpi__val">
              <RollingMetric value={pendingUnits} />
            </dd>
            <dd className="wq-hs-kpi__meta">{pendingPct}% awaiting checkout</dd>
          </div>

          <div className="wq-hs-kpi">
            <dt className="wq-hs-kpi__head">
              <span className="wq-hs-kpi__label">Reserved</span>
              <Clock className="size-4 shrink-0 text-[#2c5275]" aria-hidden="true" />
            </dt>
            <dd className="wq-hs-kpi__val">
              <RollingMetric value={reservedUnits} />
            </dd>
            <dd className="wq-hs-kpi__meta">{reservedPct}% in wait window</dd>
          </div>

          <div className="wq-hs-kpi">
            <dt className="wq-hs-kpi__head">
              <span className="wq-hs-kpi__label">Occupied</span>
              <User className="size-4 shrink-0 text-[#3c4d41]" aria-hidden="true" />
            </dt>
            <dd className="wq-hs-kpi__val">
              <RollingMetric value={occupiedUnits} />
            </dd>
            <dd className="wq-hs-kpi__meta">{occupiedPct}% currently seated</dd>
          </div>
        </dl>

        {/* Live Space occupancy meter + per-zone bar visual (hidden secondary bars on phone so hero fits 1 screen) */}
        <div className="wq-hs-panel grid gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="font-mono text-[13px] font-medium text-[#173c2d] tabular-nums">
              {occupiedUnits} / {totalUnits} units occupied
            </span>
            {latestHostUpdatedAt ? (
              <span className="wq-hs-status" data-tone="verified">
                <span className="wq-hs-status-dot" aria-hidden="true" />
                <span>
                  Host-updated · <RelativeTime date={latestHostUpdatedAt} />
                </span>
              </span>
            ) : (
              <span className="wq-hs-status" data-tone="neutral">
                <span className="wq-hs-status-dot" aria-hidden="true" />
                <span>No manual updates yet</span>
              </span>
            )}
          </div>

          <svg
            viewBox="0 0 480 28"
            preserveAspectRatio="none"
            className="h-7 w-full overflow-hidden rounded-[8px] bg-[#eff4e8]"
            role="img"
            aria-label={`Occupancy breakdown: ${availableUnits} available, ${pendingUnits} pending payment, ${reservedUnits} reserved, ${occupiedUnits} occupied`}
          >
            <rect x="0" y="0" width="480" height="28" rx="8" fill="#eff4e8" />
            {totalUnits > 0 ? (
              <>
                <rect
                  x="0"
                  y="0"
                  width={(availableUnits / totalUnits) * 480}
                  height="28"
                  fill="#215c3f"
                />
                <rect
                  x={(availableUnits / totalUnits) * 480}
                  y="0"
                  width={(pendingUnits / totalUnits) * 480}
                  height="28"
                  fill="#b79248"
                />
                <rect
                  x={((availableUnits + pendingUnits) / totalUnits) * 480}
                  y="0"
                  width={(reservedUnits / totalUnits) * 480}
                  height="28"
                  fill="#4a6d90"
                />
                <rect
                  x={((availableUnits + pendingUnits + reservedUnits) / totalUnits) * 480}
                  y="0"
                  width={(occupiedUnits / totalUnits) * 480}
                  height="28"
                  fill="#173c2d"
                />
              </>
            ) : null}
          </svg>

          {zones.length > 0 ? (
            <div className="hidden gap-2 pt-1 sm:grid sm:grid-cols-2 lg:grid-cols-3">
              {zones.slice(0, 3).map((zone) => {
                const zTotal = zone.units.length
                const zAvail = zone.units.filter(
                  (u) => u.seatState === 'available',
                ).length
                const zPct = zTotal > 0 ? Math.round((zAvail / zTotal) * 100) : 0
                return (
                  <div
                    key={zone.id}
                    className="grid gap-1.5 rounded-[10px] border border-[#173c2d]/13 bg-[#f8f9f3] px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="truncate font-medium text-[#173c2d]">
                        {zone.name}
                      </span>
                      <span className="font-mono text-[#3c4d41] tabular-nums">
                        {zAvail}/{zTotal} open
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 120 6"
                      preserveAspectRatio="none"
                      className="h-1.5 w-full overflow-hidden rounded-full bg-[#e5eddc]"
                      aria-hidden="true"
                    >
                      <rect
                        x="0"
                        y="0"
                        width={Math.round((zPct / 100) * 120)}
                        height="6"
                        rx="3"
                        fill="#215c3f"
                      />
                    </svg>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  )
}
