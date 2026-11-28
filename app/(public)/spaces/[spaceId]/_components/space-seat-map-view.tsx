'use client'

import { useState, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { AlertCircle, Armchair, Clock, LayoutGrid, List } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SeatMapGrid } from '@/components/seat-map/seat-map-grid'
import { SeatMapTile } from '@/components/seat-map/seat-map-tile'
import {
  FreshnessBadge,
  formatFreshnessLabel,
  useFreshnessNow,
} from '@/components/space/freshness-badge'
import type { HoldTerms, ViewerRole } from '@/lib/data/reservations'
import type { SeatMapUnit, SeatMapZone, SeatState, UnitType } from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'
import { HoldUnitPanel } from './hold-unit-panel'
import { SpaceUnitList } from './space-unit-list'

const DISCOVERY_HREF = '/spaces'

const TYPE_LABELS: Record<UnitType, string> = {
  seat: 'Seat',
  standing_desk: 'Standing Desk',
  room: 'Room',
}

const STATE_LABELS: Record<SeatState, string> = {
  available: 'Available',
  pending_payment: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

const STATE_DOT_CLASS: Record<SeatState, string> = {
  available: 'bg-emerald-600',
  pending_payment: 'bg-purple-600',
  reserved: 'bg-blue-600',
  occupied: 'bg-amber-600',
}

export interface SpaceSeatMapHoldConfig {
  spaceId: string
  terms: HoldTerms | null
  viewerRole: ViewerRole | null
  currentHold: { id: string; unitLabel: string; spaceName: string } | null
}

export interface SpaceSeatMapViewProps {
  zones: SeatMapZone[]
  isOpen: boolean
  initialView?: 'grid' | 'list'
  initialSelectedUnitId?: string | null
  /**
   * Space-level hold panel config so clicking any unit updates the hold panel
   * instantaneously on the client without triggering a full Server Component round-trip.
   */
  holdPanelConfig?: SpaceSeatMapHoldConfig
  /**
   * Slot for STORY-09 hold actions. Suppressed when Space is closed.
   */
  renderSelectedUnitAction?: (unit: SeatMapUnit) => ReactNode
  /**
   * Server-rendered slot alternative for STORY-09 when ?unit=<id> is loaded.
   */
  selectedUnitActionSlot?: ReactNode
}

function isPlainLeftClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

/**
 * Updates `?view=` and `?unit=` in the browser URL without triggering a full
 * Server Component navigation (matching DiscoveryShell's Next.js 16 History API pattern).
 */
export function buildSeatMapSyncUrl(
  currentHref: string,
  nextView: 'grid' | 'list',
  nextUnitId: string | null,
): string {
  const url = new URL(currentHref)
  url.searchParams.set('view', nextView)
  if (nextUnitId) {
    url.searchParams.set('unit', nextUnitId)
  } else {
    url.searchParams.delete('unit')
  }
  url.searchParams.delete('refused')
  url.searchParams.delete('from')
  url.searchParams.delete('unit_removed')
  return `${url.pathname}${url.search}${url.hash}`
}

function syncSeatMapUrl(nextView: 'grid' | 'list', nextUnitId: string | null) {
  if (typeof window === 'undefined') return
  const nextHref = buildSeatMapSyncUrl(window.location.href, nextView, nextUnitId)
  window.history.replaceState(null, '', nextHref)
}

/**
 * Seat Map & Accessible List View with Unit Selection (STORY-11 design §3 Screen 1, TSK-11.5).
 *
 * Implements:
 * - URL parameter view switcher (`?view=grid` vs `?view=list`) working before JS loads (SRS §3.2.2),
 *   enhanced with instant client-side state updates and shallow URL sync once hydrated.
 * - Shared SeatMapGrid embedding directly without extra card padding (D-062).
 * - Per-unit freshness in list view and tile accessible names.
 * - Unit selection with `holdPanelConfig` / `renderSelectedUnitAction` slot for STORY-09 hold flow.
 * - Suppressed hold slot when Space is closed (seeker-space-closed).
 */
export function SpaceSeatMapView({
  zones,
  isOpen,
  initialView = 'grid',
  initialSelectedUnitId,
  holdPanelConfig,
  renderSelectedUnitAction,
  selectedUnitActionSlot,
}: SpaceSeatMapViewProps) {
  const now = useFreshnessNow()
  const [view, setView] = useState<'grid' | 'list'>(initialView)
  const [selectedUnitIdState, setSelectedUnitIdState] = useState<string | null>(
    initialSelectedUnitId ?? null,
  )
  const [prevInitialView, setPrevInitialView] = useState(initialView)
  const [prevInitialUnitId, setPrevInitialUnitId] = useState(
    initialSelectedUnitId ?? null,
  )

  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView)
    setView(initialView)
  }
  if ((initialSelectedUnitId ?? null) !== prevInitialUnitId) {
    setPrevInitialUnitId(initialSelectedUnitId ?? null)
    setSelectedUnitIdState(initialSelectedUnitId ?? null)
  }

  const allUnits = zones.flatMap((z) => z.units)
  const selectedUnit = allUnits.find((u) => u.id === selectedUnitIdState) ?? null
  const selectedZone = selectedUnit
    ? zones.find((z) => z.units.some((u) => u.id === selectedUnit.id))
    : null
  const selectedUnitId = selectedUnit?.id ?? null

  const gridHref = selectedUnit
    ? `?view=grid&unit=${encodeURIComponent(selectedUnit.id)}`
    : '?view=grid'
  const listHref = selectedUnit
    ? `?view=list&unit=${encodeURIComponent(selectedUnit.id)}`
    : '?view=list'

  const handleSelectUnit = (unitId: string, event: MouseEvent) => {
    if (!isPlainLeftClick(event)) return
    event.preventDefault()
    setSelectedUnitIdState(unitId)
    syncSeatMapUrl(view, unitId)
  }

  const handleSwitchView = (nextView: 'grid' | 'list', event: MouseEvent) => {
    if (!isPlainLeftClick(event)) return
    event.preventDefault()
    setView(nextView)
    syncSeatMapUrl(nextView, selectedUnitId)
  }

  return (
    <section
      aria-labelledby="seat-selection-heading"
      className="min-w-0 space-y-5 rounded-3xl sm:border sm:border-border/80 sm:bg-card sm:p-6 sm:shadow-card lg:p-8"
      data-testid="space-seat-map-view"
    >
      {/* Distinct Booking & Seat Selection header: Eyebrow + Title + Floating pill view switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="min-w-0 space-y-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-accent-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            <span>Reserve a Seat</span>
          </p>
          <h2
            id="seat-selection-heading"
            className="min-w-0 font-heading text-2xl font-bold tracking-[-0.025em] wrap-anywhere text-foreground"
          >
            Seat Selection
          </h2>
          <p className="text-sm text-muted-foreground">
            Pick an open seat, desk, or room on the map to review details and book it now.
          </p>
        </div>

        <div
          role="group"
          aria-label="View switcher"
          className="inline-flex max-w-full flex-wrap rounded-full border border-border bg-surface-subtle p-1"
        >
          <Link
            href={gridHref}
            scroll={false}
            prefetch={false}
            onClick={(event) => handleSwitchView('grid', event)}
            aria-current={view === 'grid' ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-12 min-w-12 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:text-sm',
              view === 'grid'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-card hover:text-foreground',
            )}
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            <span>Seat map</span>
          </Link>

          <Link
            href={listHref}
            scroll={false}
            prefetch={false}
            onClick={(event) => handleSwitchView('list', event)}
            aria-current={view === 'list' ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-12 min-w-12 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:text-sm',
              view === 'list'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-card hover:text-foreground',
            )}
          >
            <List className="size-4" aria-hidden="true" />
            <span>Accessible list</span>
          </Link>
        </div>
      </div>

      {/* Main Split Area: Seat map / list alongside the sticky Selected Unit panel from md up */}
      <div
        className={cn(
          'grid grid-cols-1 items-start gap-6',
          allUnits.length > 0 && 'md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
        )}
      >
        <div className="min-w-0">
          {view === 'grid' ? (
            <div className="w-full overflow-x-auto px-1 pt-1 pb-2">
              {/* Direct embedding without extra card padding to fit 328px at 360px viewport (D-062) */}
              <SeatMapGrid
                zones={zones}
                renderUnit={(unit) => {
                  const isSelected = unit.id === selectedUnitId
                  const typeLabel = TYPE_LABELS[unit.unitType] ?? unit.unitType
                  const stateLabel = STATE_LABELS[unit.seatState] ?? unit.seatState
                  const freshnessLabel = formatFreshnessLabel(unit.hostUpdatedAt, now)
                  const tileAria = `${unit.label}, ${typeLabel}, ${stateLabel}, ${freshnessLabel}`

                  return (
                    <Link
                      href={`?view=grid&unit=${encodeURIComponent(unit.id)}`}
                      scroll={false}
                      prefetch={false}
                      onClick={(event) => handleSelectUnit(unit.id, event)}
                      aria-label={tileAria}
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'group relative flex h-full min-h-12 w-full min-w-[48px] items-stretch rounded-xl p-0 text-left transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none',
                        isSelected && 'ring-2 ring-primary ring-offset-2',
                      )}
                    >
                      <SeatMapTile
                        unit={unit}
                        className={cn(
                          'pointer-events-none transition-all',
                          isSelected ? 'shadow-card-hover' : 'group-hover:shadow-card',
                        )}
                      />
                    </Link>
                  )
                }}
              />
            </div>
          ) : (
            <SpaceUnitList
              zones={zones}
              selectedUnitId={selectedUnitId}
              onSelectUnit={handleSelectUnit}
            />
          )}
        </div>

        {/* Selected Unit Panel (reservation ticket card side-by-side from md up) */}
        {allUnits.length > 0 && (
          <div className="min-w-0 md:sticky md:top-6">
            {selectedUnit ? (
              <Card
                data-testid="selected-unit-panel"
                className="gap-0 rounded-3xl border border-primary/25 bg-card py-0 shadow-float ring-0"
              >
                <CardHeader className="rounded-t-[calc(1.5rem-1px)] bg-gradient-to-r from-primary via-forest-mid to-forest-deep px-6 py-5 text-white">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <CardTitle className="min-w-0 font-heading text-xl font-bold wrap-anywhere text-white">
                      Selected Unit: {selectedUnit.label}
                    </CardTitle>
                    <span className="min-w-0 rounded-full bg-brass px-3 py-0.5 text-xs font-bold wrap-anywhere text-brass-foreground">
                      {selectedZone?.name ?? 'Zone'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 sm:text-sm">
                    <div className="min-w-0 rounded-2xl border border-border/70 bg-surface-subtle p-3.5">
                      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Type
                      </span>
                      <span className="mt-0.5 block font-semibold wrap-anywhere text-foreground">
                        {TYPE_LABELS[selectedUnit.unitType] ?? selectedUnit.unitType}
                      </span>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-border/70 bg-surface-subtle p-3.5">
                      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Capacity
                      </span>
                      <span className="mt-0.5 block font-semibold wrap-anywhere text-foreground">
                        {selectedUnit.capacity ?? 1}{' '}
                        {(selectedUnit.capacity ?? 1) === 1 ? 'person' : 'people'}
                      </span>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-border/70 bg-surface-subtle p-3.5">
                      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Status
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 font-semibold wrap-anywhere text-foreground">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-2 shrink-0 rounded-full',
                            STATE_DOT_CLASS[selectedUnit.seatState] ??
                              'bg-muted-foreground',
                          )}
                        />
                        <span>
                          {STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}
                        </span>
                      </span>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-border/70 bg-surface-subtle p-3.5">
                      <span className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Freshness
                      </span>
                      <FreshnessBadge
                        date={selectedUnit.hostUpdatedAt}
                        className="mt-0.5 block font-semibold wrap-anywhere text-foreground"
                      />
                    </div>
                  </div>

                  {/* Actions & Status Notices */}
                  {!isOpen ? (
                    <Alert
                      data-testid="selected-unit-space-closed"
                      variant="default"
                      className="rounded-2xl border-0 bg-muted/70"
                    >
                      <Clock
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <AlertTitle>This Space is closed now</AlertTitle>
                      <AlertDescription className="space-y-2">
                        <p>
                          You can review seats and amenities; reservations open during
                          operating hours.
                        </p>
                        <div>
                          <Link
                            href={DISCOVERY_HREF}
                            className="inline-flex min-h-12 items-center rounded-xs font-medium text-primary underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                          >
                            Explore other spaces
                          </Link>
                        </div>
                      </AlertDescription>
                    </Alert>
                  ) : selectedUnit.seatState === 'available' ? (
                    <div
                      data-testid="selected-unit-hold-action"
                      className="border-t border-dashed border-border pt-5"
                    >
                      {renderSelectedUnitAction ? (
                        renderSelectedUnitAction(selectedUnit)
                      ) : holdPanelConfig ? (
                        <HoldUnitPanel
                          key={selectedUnit.id}
                          spaceId={holdPanelConfig.spaceId}
                          unit={{ id: selectedUnit.id, label: selectedUnit.label }}
                          terms={holdPanelConfig.terms}
                          viewerRole={holdPanelConfig.viewerRole}
                          view={view}
                          currentHold={holdPanelConfig.currentHold}
                        />
                      ) : (
                        ((selectedUnit.id === initialSelectedUnitId
                          ? selectedUnitActionSlot
                          : undefined) ?? (
                          <p className="text-xs text-muted-foreground">
                            Ready for reservation hold.
                          </p>
                        ))
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 rounded-2xl border border-amber-600/25 bg-amber-50 p-4 text-xs text-amber-900">
                      <AlertCircle
                        className="size-4 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 wrap-anywhere">
                        This unit is currently{' '}
                        <strong className="font-semibold">
                          {STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}
                        </strong>
                        . It is not available to hold right now.
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle p-8 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-2xs">
                  <Armchair className="size-5" aria-hidden="true" />
                </div>
                <p className="font-heading text-lg font-medium text-foreground">
                  Choose a unit on the map
                </p>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                  Select any seat, desk, or room to view its details and reservation
                  options.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
