import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { Badge } from '@/components/ui/badge'
import { getSeatMap } from '@/lib/data/seat-map'
import type { SeatMapZone } from '@/lib/seat-map/grid'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { cn } from '@/lib/utils'

import { SpaceSubNav } from '../_components/space-sub-nav'
import type { RemovalTarget } from './_components/confirm-removal'
import { SeatMapBuilder } from './_components/seat-map-builder'
import { SeatMapListView } from './_components/seat-map-list-view'

export const metadata: Metadata = { title: 'Seat map' }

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

/**
 * The Host's seat map builder for one of their own Spaces (STORY-07 design §3,
 * TSK-07.6, TSK-07.7). Like the edit page, it loads the Space owner-scoped: a malformed id, a
 * missing Space, another Host's Space and an Administrator all get the not-found page
 * (STORY-05 §1.3). Editing the seat map doesn't change the Space's Verification
 * status (Host setup journey W4, D-027). Offers both snap-grid view and accessible
 * list view alternatives.
 */
export default async function SeatMapPage({
  params,
  searchParams,
}: PageProps<'/host/spaces/[spaceId]/seat-map'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (STORY-05 design §2.4).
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

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
              {/* A 48 x 48 px target, not just the text (SRS §3.2.2, #374). */}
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
              Seat map
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] wrap-anywhere text-foreground sm:text-3xl">
                {space.name}
              </h1>
              <Badge
                variant={status.variant}
                className="rounded-md px-2 py-0.5 text-xs font-medium"
              >
                {status.label}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Arrange seats, standing desks, and group rooms by zone. Changes save
              automatically.
            </p>
          </div>
        </div>

        <SpaceSubNav spaceId={space.id} current="seat-map" />
      </div>

      <div className="rounded-xl border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-foreground/10 bg-surface-subtle/60 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="size-2.5 rounded-full bg-foreground/15" />
              <span className="size-2.5 rounded-full bg-foreground/15" />
            </span>
            <span className="text-xs text-muted-foreground">
              Host <span className="mx-1 opacity-50">/</span>{' '}
              <strong className="font-medium text-foreground">Seat map</strong>
            </span>
          </div>

          {/* Each link is at least 48×48 px, like every control (D-031). */}
          <div
            role="group"
            aria-label="View switcher"
            className="inline-flex rounded-lg border border-foreground/12 bg-background p-1 text-muted-foreground"
          >
            <Link
              href={gridHref}
              aria-current={!isListView ? 'page' : undefined}
              className={cn(
                'inline-flex h-12 min-w-12 items-center justify-center rounded-md px-4 text-xs font-medium ring-offset-background transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none',
                !isListView
                  ? 'bg-primary text-primary-foreground shadow-2xs'
                  : 'hover:bg-surface-subtle hover:text-foreground',
              )}
            >
              Grid
            </Link>
            <Link
              href={listHref}
              aria-current={isListView ? 'page' : undefined}
              className={cn(
                'inline-flex h-12 min-w-12 items-center justify-center rounded-md px-4 text-xs font-medium ring-offset-background transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none',
                isListView
                  ? 'bg-primary text-primary-foreground shadow-2xs'
                  : 'hover:bg-surface-subtle hover:text-foreground',
              )}
            >
              List
            </Link>
          </div>
        </div>

        <div className="p-[8px] sm:p-6">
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
        </div>
      </div>
    </div>
  )
}
