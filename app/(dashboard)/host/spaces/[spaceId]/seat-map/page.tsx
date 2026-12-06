import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  Armchair,
  DoorClosed,
  Grid2x2,
  Layers,
  LayoutGrid,
  List,
  QrCode,
} from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSeatMap } from '@/lib/data/seat-map'
import type { SeatMapZone } from '@/lib/seat-map/grid'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { HostSeatLegend, RollingMetric } from '../_components/host-spatial-grid'
import { SpaceSubNav } from '../_components/space-sub-nav'
import type { RemovalTarget } from './_components/confirm-removal'
import { SeatMapBuilder } from './_components/seat-map-builder'
import { SeatMapListView } from './_components/seat-map-list-view'

export const metadata: Metadata = {
  title: 'Seat map',
  description:
    'Design and organize your Worq Space on a 6-column snap grid with zones, seats, standing desks, and whole rooms.',
  openGraph: {
    title: 'Seat map — Worq',
    description:
      'Design and organize your Worq Space on a 6-column snap grid with zones, seats, standing desks, and whole rooms.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Seat map — Worq',
    description:
      'Design and organize your Worq Space on a 6-column snap grid with zones, seats, standing desks, and whole rooms.',
    images: ['/images/public-landing/share.jpg'],
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

type Query = Record<string, string | string[] | undefined>

/**
 * Constructs the URL for switching between Grid and List views while preserving
 * current query context (e.g. active removal confirmations).
 */
export function buildViewHref(
  baseHref: string,
  query: Query,
  targetView: 'grid' | 'list',
): string {
  const params = new URLSearchParams()
  for (const [key, val] of Object.entries(query)) {
    if (key === 'view') continue
    if (typeof val === 'string') {
      params.set(key, val)
    } else if (Array.isArray(val)) {
      for (const item of val) params.append(key, item)
    }
  }
  if (targetView === 'list') {
    params.set('view', 'list')
  }
  const qs = params.toString()
  return qs ? `${baseHref}?${qs}` : baseHref
}

/**
 * The confirmation step's target (STORY-07 design §3): ?remove=<unit id> or
 * ?delete-zone=<zone id>. An id that isn't in this Space, or no longer exists, is
 * ignored, so a stale link shows the map as it is.
 */
export function findRemovalTarget(
  zones: SeatMapZone[],
  query: Query,
): RemovalTarget | null {
  const one = (value: string | string[] | undefined) =>
    typeof value === 'string'
      ? value
      : Array.isArray(value) && typeof value[0] === 'string'
        ? value[0]
        : undefined

  const unitId = one(query.remove)
  if (unitId) {
    for (const zone of zones) {
      const unit = zone.units.find((u) => u.id === unitId)
      if (unit) {
        return {
          kind: 'unit',
          id: unit.id,
          label: unit.label,
          zoneId: zone.id,
          zoneName: zone.name,
        }
      }
    }
  }

  const zoneId = one(query['delete-zone'])
  const zone = zoneId ? zones.find((z) => z.id === zoneId) : undefined
  if (zone) {
    return { kind: 'zone', id: zone.id, name: zone.name, unitCount: zone.units.length }
  }
  return null
}

function statusTone(status: string): 'verified' | 'pending' | 'attention' | 'neutral' {
  if (status === 'verified') return 'verified'
  if (status === 'pending') return 'pending'
  if (status === 'rejected' || status === 'taken_down') return 'attention'
  return 'neutral'
}

/**
 * The Host's seat map builder for one of their own Spaces (STORY-07 design §3,
 * STORY-17, TSK-07.6, TSK-07.7). Offers both snap-grid view and accessible list view.
 */
export default async function SeatMapPage({
  params,
  searchParams,
}: PageProps<'/host/spaces/[spaceId]/seat-map'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost')

  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const query = await searchParams
  const isListView = query.view === 'list'
  const zones = await getSeatMap(supabase, space.id)
  const confirm = findRemovalTarget(zones, query)
  const status = statusBadges[space.status]
  const baseHref = `/host/spaces/${space.id}/seat-map`

  const gridHref = buildViewHref(baseHref, query, 'grid')
  const listHref = buildViewHref(baseHref, query, 'list')

  const allUnits = zones.flatMap((z) => z.units)
  const seatCount = allUnits.filter((u) => u.unitType === 'seat').length
  const standingCount = allUnits.filter((u) => u.unitType === 'standing_desk').length
  const roomCount = allUnits.filter((u) => u.unitType === 'room').length
  const totalUnits = allUnits.length

  return (
    <>
      <section
        id="seat-map-overview"
        className="hero wq-op-hero wrap-anywhere"
        data-enter
        aria-labelledby="seat-map-page-title"
      >
        <div className="wrap wq-op-hero__wrap">
          <div className="hero-text grid gap-3.5">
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
                  Seat map
                </li>
              </ol>
            </nav>

            <div className="wq-hs-header">
              <div className="wq-hs-header__main">
                <p className="wq-hs-kicker">Spatial snap-grid editor</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 id="seat-map-page-title" className="wq-hs-title">
                    Seat map
                  </h1>
                  <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                    <span className="wq-hs-status-dot" aria-hidden="true" />
                    <span>{status.label}</span>
                  </span>
                </div>
                <p className="wq-hs-lead">
                  {space.name} · Changes save automatically on the 6-column snap grid.
                </p>
              </div>

              <div className="wq-hs-header__actions">
                <div role="group" aria-label="View switcher" className="wq-op-switch">
                  <Link
                    href={gridHref}
                    aria-current={!isListView ? 'page' : undefined}
                    data-active={!isListView ? 'true' : undefined}
                    className="wq-op-switch__opt"
                  >
                    {!isListView ? (
                      <span aria-hidden="true" className="wq-op-switch__pill" />
                    ) : null}
                    <LayoutGrid
                      className="relative z-10 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">Grid</span>
                  </Link>
                  <Link
                    href={listHref}
                    aria-current={isListView ? 'page' : undefined}
                    data-active={isListView ? 'true' : undefined}
                    className="wq-op-switch__opt"
                  >
                    {isListView ? (
                      <span aria-hidden="true" className="wq-op-switch__pill" />
                    ) : null}
                    <List className="relative z-10 size-4 shrink-0" aria-hidden="true" />
                    <span className="relative z-10">List</span>
                  </Link>
                </div>

                <Link
                  href={`/host/spaces/${space.id}/occupancy`}
                  className="wq-hs-btn wq-hs-btn--primary"
                >
                  Open occupancy console
                </Link>
              </div>
            </div>

            <div data-ui="seat-map-telemetry" className="grid min-w-0 gap-3.5">
              <dl className="wq-hs-kpi-grid" aria-label="Seat map inventory summary">
                <div className="wq-hs-kpi wq-hs-kpi--accent">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Zones</span>
                    <Layers
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={zones.length} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Ordered floor sections</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Mapped units</span>
                    <Grid2x2
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={totalUnits} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">6-column snap grid</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Seats and desks</span>
                    <Armchair
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={seatCount + standingCount} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">
                    {seatCount} {seatCount === 1 ? 'seat' : 'seats'} · {standingCount}{' '}
                    standing
                  </dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Whole rooms</span>
                    <DoorClosed
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={roomCount} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Multi-cell group spaces</dd>
                </div>
              </dl>

              <div className="wq-hs-panel grid gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <HostSeatLegend />
                  <span className="font-mono text-[13px] font-medium text-[#3c4d41] tabular-nums">
                    {seatCount} seats · {standingCount} standing · {roomCount} rooms
                  </span>
                </div>

                <svg
                  viewBox="0 0 480 24"
                  preserveAspectRatio="none"
                  className="hidden h-6 w-full overflow-hidden rounded-[8px] bg-[#eff4e8] sm:block"
                  role="img"
                  aria-label={`Unit type mix: ${seatCount} seats, ${standingCount} standing desks, ${roomCount} rooms`}
                >
                  <rect x="0" y="0" width="480" height="24" rx="8" fill="#eff4e8" />
                  {totalUnits > 0 ? (
                    <>
                      <rect
                        x="0"
                        y="0"
                        width={(seatCount / totalUnits) * 480}
                        height="24"
                        fill="#215c3f"
                      />
                      <rect
                        x={(seatCount / totalUnits) * 480}
                        y="0"
                        width={(standingCount / totalUnits) * 480}
                        height="24"
                        fill="#4a6d90"
                      />
                      <rect
                        x={((seatCount + standingCount) / totalUnits) * 480}
                        y="0"
                        width={(roomCount / totalUnits) * 480}
                        height="24"
                        fill="#b79248"
                      />
                    </>
                  ) : null}
                </svg>
              </div>
            </div>

            <SpaceSubNav spaceId={space.id} current="seat-map" />
          </div>
        </div>
      </section>

      <section
        id="seat-map-editor"
        className="section wq-op-section wrap-anywhere"
        aria-labelledby="seat-map-editor-heading"
      >
        <div className="wrap wq-op-section__wrap">
          <div className="wq-hs-section-head">
            <div className="space-y-0.5">
              <h2 id="seat-map-editor-heading" className="wq-hs-section-title">
                {isListView ? 'Accessible seat map list' : 'Snap-grid seat map builder'}
              </h2>
              <p className="text-[16px] text-pretty text-[#3c4d41]">
                {isListView
                  ? 'Add, edit, reorder, or remove zones and units using keyboard-first forms.'
                  : 'Pick a unit type to place on empty cells, or select a unit to edit, move, or remove it.'}
              </p>
            </div>
          </div>

          {isListView ? (
            <SeatMapListView
              spaceId={space.id}
              zones={zones}
              confirm={confirm}
              baseHref={baseHref}
            />
          ) : (
            <SeatMapBuilder
              spaceId={space.id}
              zones={zones}
              confirm={confirm}
              baseHref={baseHref}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-[14px] text-[#3c4d41]">
              Manage live seat availability or verify arriving Seekers using your saved
              layout.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/host/spaces/${space.id}/check-in`}
                className="wq-hs-btn wq-hs-btn--outline"
              >
                <QrCode className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Check-in desk
              </Link>
              <Link
                href={`/host/spaces/${space.id}/occupancy`}
                className="wq-hs-btn wq-hs-btn--primary"
              >
                Open occupancy console
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
