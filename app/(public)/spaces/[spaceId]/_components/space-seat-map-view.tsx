'use client'

import { useState, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { AlertCircle, Armchair, Clock, LayoutGrid, List } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
  available: 'bg-[#215c3f]',
  pending_payment: 'bg-[#b79248]',
  reserved: 'bg-[#2b5e8f]',
  occupied: 'bg-[#7a786c]',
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
  coverPhotoUrl?: string | null
  spaceName?: string
  holdPanelConfig?: SpaceSeatMapHoldConfig
  renderSelectedUnitAction?: (unit: SeatMapUnit) => ReactNode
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
 * Seat Map & Accessible List View with Unit Selection (STORY-11 + STORY-17).
 * Uses the kit's 12-column .grid (span-6 canvas + span-6 start-7 hold panel).
 */
export function SpaceSeatMapView({
  zones,
  isOpen,
  initialView = 'grid',
  initialSelectedUnitId,
  coverPhotoUrl,
  spaceName,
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
  }

  const handleSwitchView = (nextView: 'grid' | 'list', event: MouseEvent) => {
    if (!isPlainLeftClick(event)) return
    event.preventDefault()
    setView(nextView)
  }

  return (
    <div
      aria-labelledby="seat-selection-heading"
      className="min-w-0 space-y-5"
      data-testid="space-seat-map-view"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p id="seat-selection-heading" className="m-0 text-base text-[#173c2d]">
          Pick an open unit on the floor plan or switch to the list view.
        </p>

        <div role="group" aria-label="View switcher" className="wq-sp-view-switcher">
          <Link
            href={gridHref}
            scroll={false}
            prefetch={false}
            onClick={(event) => handleSwitchView('grid', event)}
            aria-current={view === 'grid' ? 'page' : undefined}
            className={`btn ${view === 'grid' ? 'btn--primary' : 'btn--ghost'}`}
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
            className={`btn ${view === 'list' ? 'btn--primary' : 'btn--ghost'}`}
          >
            <List className="size-4" aria-hidden="true" />
            <span>Accessible list</span>
          </Link>
        </div>
      </div>

      <div className={allUnits.length > 0 ? 'wq-sp-split' : 'min-w-0'}>
        <div className="wq-sp-canvas wq-sp-col-left">
          {view === 'grid' ? (
            <div className="panel wq-sp-grid-frame w-full overflow-x-auto">
              <SeatMapGrid
                zones={zones}
                className="max-w-none"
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
                      role="option"
                      aria-selected={isSelected}
                      onClick={(event) => handleSelectUnit(unit.id, event)}
                      aria-label={tileAria}
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'group relative flex h-full min-h-12 w-full min-w-[48px] items-stretch rounded-xl p-0 text-left transition-all focus-visible:ring-2 focus-visible:ring-[#215c3f] focus-visible:ring-offset-2 focus-visible:outline-none',
                        isSelected && 'ring-2 ring-[#215c3f] ring-offset-2',
                      )}
                    >
                      <SeatMapTile
                        unit={unit}
                        className={cn(
                          'pointer-events-none transition-transform duration-150',
                          isSelected
                            ? 'scale-[1.02] shadow-md'
                            : 'group-hover:-translate-y-0.5 group-hover:shadow-sm',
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

        {allUnits.length > 0 && (
          <aside
            className="panel wq-sp-hold wq-sp-col-right"
            aria-label="Selected unit details"
          >
            {coverPhotoUrl ? (
              <div className="wq-sp-hold__thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverPhotoUrl}
                  alt={spaceName ? `${spaceName} seating area` : 'Space seating area'}
                  width={640}
                  height={280}
                  loading="lazy"
                />
              </div>
            ) : null}
            {selectedUnit ? (
              <div data-testid="selected-unit-panel" className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#173c2d]/12 pb-4">
                  <div className="min-w-0">
                    <p className="wq-sp-hold__eyebrow">{selectedZone?.name ?? 'Zone'}</p>
                    <h3 className="wq-sp-hold__title">
                      Selected Unit: {selectedUnit.label}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#173c2d]/18 bg-[#f8f9f3] px-3 py-1 font-mono text-xs font-medium text-[#173c2d]">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        STATE_DOT_CLASS[selectedUnit.seatState] ?? 'bg-[#7a786c]',
                      )}
                    />
                    {STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="min-w-0 rounded-xl bg-[#f8f9f3] p-3">
                    <dt className="font-mono text-xs tracking-wider text-[#173c2d] uppercase">
                      Type
                    </dt>
                    <dd className="mt-1 font-medium text-[#173c2d]">
                      {TYPE_LABELS[selectedUnit.unitType] ?? selectedUnit.unitType}
                    </dd>
                  </div>
                  <div className="min-w-0 rounded-xl bg-[#f8f9f3] p-3">
                    <dt className="font-mono text-xs tracking-wider text-[#173c2d] uppercase">
                      Capacity
                    </dt>
                    <dd className="mt-1 font-medium text-[#173c2d]">
                      {selectedUnit.capacity ?? 1}{' '}
                      {(selectedUnit.capacity ?? 1) === 1 ? 'person' : 'people'}
                    </dd>
                  </div>
                  <div className="col-span-2 min-w-0 rounded-xl bg-[#f8f9f3] p-3">
                    <dt className="font-mono text-xs tracking-wider text-[#173c2d] uppercase">
                      Freshness
                    </dt>
                    <dd className="mt-1 font-medium text-[#173c2d]">
                      <FreshnessBadge date={selectedUnit.hostUpdatedAt} />
                    </dd>
                  </div>
                </dl>

                {!isOpen ? (
                  <Alert
                    data-testid="selected-unit-space-closed"
                    variant="default"
                    className="rounded-xl border border-[#173c2d]/15 bg-[#f8f9f3]"
                  >
                    <Clock
                      className="size-4 shrink-0 text-[#215c3f]"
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
                          className="inline-flex min-h-11 items-center font-medium text-[#215c3f] underline underline-offset-4 hover:text-[#173c2d]"
                        >
                          Explore other spaces
                        </Link>
                      </div>
                    </AlertDescription>
                  </Alert>
                ) : selectedUnit.seatState === 'available' ? (
                  <div
                    data-testid="selected-unit-hold-action"
                    className="border-t border-[#173c2d]/12 pt-4"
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
                        <p className="wq-sp-hold__note">Ready for reservation hold.</p>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#b79248]/45 bg-[#faf3de] p-3.5 text-sm text-[#4a340c]">
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0 text-[#8b6914]"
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
              </div>
            ) : (
              <div className="space-y-3">
                <Armchair className="size-12 text-[#215c3f]" aria-hidden="true" />
                <h3 className="wq-sp-hold__title">Choose a unit on the map</h3>
                <p className="wq-sp-hold__note">
                  Select an available seat, standing desk, or room on the grid to inspect
                  its freshness timestamp and start a hold.
                </p>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
