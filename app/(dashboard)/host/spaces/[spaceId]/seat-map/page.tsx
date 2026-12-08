import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { LayoutGrid, List } from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSeatMap } from '@/lib/data/seat-map'
import { getSpaceCoverUrl } from '@/lib/data/space-cover'
import type { SeatMapZone } from '@/lib/seat-map/grid'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceWorkspaceHeader } from '../_components/space-workspace-header'
import { WorkspaceWindow } from '../_components/workspace-window'
import type { RemovalTarget } from './_components/confirm-removal'
import { SeatMapBuilder } from './_components/seat-map-builder'
import { SeatMapListView } from './_components/seat-map-list-view'

export const metadata: Metadata = {
  title: 'Seat map',
  description:
    'Design and organize your Worq Space on a 6-column snap grid with zones, seats, standing desks, and whole rooms.',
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
  const [zones, coverUrl] = await Promise.all([
    getSeatMap(supabase, space.id),
    getSpaceCoverUrl(supabase, space.id),
  ])
  const confirm = findRemovalTarget(zones, query)
  const status = statusBadges[space.status]
  const baseHref = `/host/spaces/${space.id}/seat-map`

  const gridHref = buildViewHref(baseHref, query, 'grid')
  const listHref = buildViewHref(baseHref, query, 'list')

  return (
    <section
      id="seat-map-overview"
      className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
      data-enter
      aria-labelledby="seat-map-page-title"
    >
      <div className="wrap wq-op-hero__wrap">
        <SpaceWorkspaceHeader
          spaceId={space.id}
          spaceName={space.name}
          coverUrl={coverUrl}
          crumb="Seat map"
          current="seat-map"
          titleId="seat-map-page-title"
          title="Seat map"
          badge={
            <span className="wq-hs-status" data-tone={statusTone(space.status)}>
              <span className="wq-hs-status-dot" aria-hidden="true" />
              <span>{status.label}</span>
            </span>
          }
          lead={`${space.name} · Arrange seats, standing desks and group rooms by zone. Changes save automatically.`}
        />

        <WorkspaceWindow
          here="Seat map"
          tools={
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
          }
        >
          <h2 id="seat-map-editor-heading" className="sr-only">
            {isListView ? 'Accessible seat map list' : 'Snap-grid seat map builder'}
          </h2>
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
        </WorkspaceWindow>
      </div>
    </section>
  )
}
