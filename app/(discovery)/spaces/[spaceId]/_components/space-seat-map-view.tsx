'use client'

import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useInView,
  type Variants,
} from 'framer-motion'

import {
  FreshnessBadge,
  formatFreshnessLabel,
  useFreshnessNow,
} from '@/components/space/freshness-badge'
import type { SpacePackage } from '@/lib/data/packages'
import type { HoldTerms, ViewerRole } from '@/lib/data/reservations'
import {
  GRID_COLS,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
  getZoneColCount,
  getZoneRowCount,
  type SeatMapUnit,
  type SeatMapZone,
  type SeatState,
  type UnitType,
} from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'
import { HoldUnitPanel } from './hold-unit-panel'
import { SpaceUnitList } from './space-unit-list'
import { useHydrated } from './use-hydrated'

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

const STATE_ORDER: SeatState[] = ['available', 'pending_payment', 'reserved', 'occupied']

export interface SpaceSeatMapHoldConfig {
  spaceId: string
  terms: HoldTerms | null
  viewerRole: ViewerRole | null
  currentHold: { id: string; unitLabel: string; spaceName: string } | null
  packages?: SpacePackage[]
  overtimeRatePhp?: number
  allowsOpenTime?: boolean
  openTimeRatePhp?: number | null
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
  /** Slot for STORY-09 hold actions. Suppressed when Space is closed. */
  renderSelectedUnitAction?: (unit: SeatMapUnit) => ReactNode
  /** Server-rendered slot alternative for STORY-09 when ?unit=<id> is loaded. */
  selectedUnitActionSlot?: ReactNode
  /** The refresh control (SeatMapRefresh), drawn over the map it refreshes. */
  refreshControl?: ReactNode
}

/** Tiles rise into place in reading order once the grid scrolls into view (STORY-17). */
const CELL_VARIANTS: Variants = {
  // no scale in the reveal: a unit is always its full 48 px tap size (SRS §3.2.2)
  hidden: { opacity: 0, y: 10, transition: { duration: 0 } },
  shown: (order: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 420,
      damping: 30,
      delay: Math.min(order * 0.022, 0.55),
    },
  }),
}

const RING_SPRING = { type: 'spring', stiffness: 520, damping: 38 } as const
const PANEL_ENTER = { opacity: 0, y: 10 }
const PANEL_SPRING = { type: 'spring', stiffness: 380, damping: 32 } as const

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

/** The unit's type, drawn small in the tile's corner (a desk, a standing desk, a room's door). */
function TypeGlyph({ type }: { type: UnitType }) {
  if (type === 'room') {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="sp-tile__glyph">
        <path d="M3.5 14V2.5h9V14M2 14h12M10 8.5v.5" />
      </svg>
    )
  }
  if (type === 'standing_desk') {
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="sp-tile__glyph">
        <path d="M2.5 5h11M8 5v9M5 14h6" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="sp-tile__glyph">
      <path d="M2.5 7h11M4 7v6M12 7v6M5.5 4.5h5" />
    </svg>
  )
}

/** Each state's own mark, so the states differ by shape as well as colour. */
function StateMark({ state }: { state: SeatState }) {
  return <span aria-hidden="true" className="sp-mark" data-state={state} />
}

/** The four seat states, each a swatch in its own fill and mark (FR-3.1). */
function SeatLegend() {
  return (
    <ul className="sp-legend" aria-label="Seat map legend">
      {STATE_ORDER.map((state) => (
        <li key={state}>
          <span className="sp-legend__swatch" data-state={state} aria-hidden="true">
            <StateMark state={state} />
          </span>
          {STATE_LABELS[state]}
        </li>
      ))}
    </ul>
  )
}

/** One zone of the Host's snap grid (STORY-07, D-062), with the units placed as the Host drew them. */
function ZonePlan({
  zone,
  renderUnit,
  selectedUnitId,
}: {
  zone: SeatMapZone
  renderUnit: (unit: SeatMapUnit) => ReactNode
  selectedUnitId: string | null
}) {
  const planRef = useRef<HTMLDivElement>(null)
  const inView = useInView(planRef, { once: true, amount: 0.15 })
  const hydrated = useHydrated()
  // The server draws every tile in place; after hydration a grid still below the fold hides its
  // tiles and lets them rise in when it is scrolled to.
  const cellState = !hydrated || inView ? 'shown' : 'hidden'

  const rowCount = Math.min(MAX_GRID_ROWS, Math.max(1, getZoneRowCount(zone.units)))
  const colCount = Math.min(MAX_GRID_COLS, getZoneColCount(zone.units))
  const covered = new Set<string>()
  const placed: Array<{ unit: SeatMapUnit; span: number }> = []

  for (const unit of zone.units) {
    if (
      !Number.isFinite(unit.row) ||
      !Number.isFinite(unit.col) ||
      unit.row < 0 ||
      unit.row >= MAX_GRID_ROWS ||
      unit.col < 0 ||
      unit.col >= MAX_GRID_COLS
    ) {
      continue
    }
    const span = Math.max(1, Math.min(unit.colSpan || 1, colCount - unit.col))
    let collides = false
    for (let c = unit.col; c < unit.col + span; c++) {
      if (covered.has(`${unit.row},${c}`)) collides = true
    }
    if (collides) continue
    for (let c = unit.col; c < unit.col + span; c++) covered.add(`${unit.row},${c}`)
    placed.push({ unit, span })
  }

  return (
    <section className="sp-zone-plan" aria-labelledby={`zone-heading-${zone.id}`}>
      <div className="sp-zone-plan__head">
        <h3 id={`zone-heading-${zone.id}`} tabIndex={-1} className="sp-zone-plan__name">
          {zone.name}
        </h3>
        {placed.length > 0 ? (
          <span className="sp-zone-plan__count">
            {placed.filter(({ unit }) => unit.seatState === 'available').length} of{' '}
            {placed.length} free
          </span>
        ) : null}
      </div>
      {placed.length === 0 ? (
        <p className="muted">No units in this zone.</p>
      ) : (
        <div className="w-full overflow-x-auto pb-1.5">
          <div
            ref={planRef}
            className="sp-plan"
            role="group"
            aria-label={`${zone.name} seat grid`}
            style={{
              gridTemplateRows: `repeat(${rowCount}, var(--sp-cell))`,
              gridTemplateColumns: `repeat(${colCount}, minmax(56px, 1fr))`,
              minWidth: colCount > GRID_COLS ? `${colCount * 64}px` : undefined,
            }}
          >
            {placed.map(({ unit, span }) => (
              <motion.div
                key={unit.id}
                className="sp-plan__cell"
                style={{
                  gridColumn: `${unit.col + 1} / span ${span}`,
                  gridRow: `${unit.row + 1}`,
                }}
                variants={CELL_VARIANTS}
                custom={unit.row * colCount + unit.col}
                initial={false}
                animate={cellState}
              >
                {renderUnit(unit)}
                {unit.id === selectedUnitId ? (
                  // One ring for the whole map: it glides from the last unit to the one just picked.
                  <motion.span
                    layoutId="sp-selected-ring"
                    className="sp-ring"
                    aria-hidden="true"
                    transition={RING_SPRING}
                  />
                ) : null}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

/**
 * Seat map and accessible list with unit selection (STORY-11 design §3 Screen 1, TSK-11.5), drawn
 * as the hero of the profile's seat section (STORY-17): the Host's snap grid on the left, the
 * selected unit and its hold panel beside it from 1024 px (sticky inside the section).
 *
 * - `?view=grid` / `?view=list` and `?unit=<id>` work before JavaScript loads (SRS §3.2.2); once
 *   hydrated, changes stay in React state rather than `history.replaceState`, which would desync the
 *   App Router and make `SeatMapRefresh`'s `router.refresh()` scroll back to the top.
 * - Every tile is a link whose name reads the label, type, state and freshness in words.
 * - The hold slot is suppressed while the Space is closed (seeker-space-closed).
 */
export function SpaceSeatMapView({
  zones,
  isOpen,
  initialView = 'grid',
  initialSelectedUnitId,
  holdPanelConfig,
  renderSelectedUnitAction,
  selectedUnitActionSlot,
  refreshControl,
}: SpaceSeatMapViewProps) {
  const now = useFreshnessNow()
  const hydrated = useHydrated()
  const panelRef = useRef<HTMLElement>(null)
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

  const renderTile = (unit: SeatMapUnit) => {
    const isSelected = unit.id === selectedUnitId
    const typeLabel = TYPE_LABELS[unit.unitType] ?? unit.unitType
    const stateLabel = STATE_LABELS[unit.seatState] ?? unit.seatState
    const freshnessLabel = formatFreshnessLabel(unit.hostUpdatedAt, now)
    const isRoom = unit.unitType === 'room' && unit.capacity != null
    const displayLabel = isRoom ? `${unit.label} (${unit.capacity})` : unit.label

    return (
      <Link
        href={`?view=grid&unit=${encodeURIComponent(unit.id)}`}
        scroll={false}
        prefetch={false}
        onClick={(event) => handleSelectUnit(unit.id, event)}
        aria-label={`${unit.label}, ${typeLabel}, ${stateLabel}, ${freshnessLabel}`}
        aria-current={isSelected ? 'true' : undefined}
        className="sp-tile"
        data-state={unit.seatState}
        data-selected={isSelected ? 'true' : undefined}
      >
        <span className="sp-tile__top">
          <TypeGlyph type={unit.unitType} />
          <StateMark state={unit.seatState} />
        </span>
        <span className="sp-tile__label">{displayLabel}</span>
      </Link>
    )
  }

  const scrollToTicket = () => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    panelRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    panelRef.current?.focus({ preventScroll: true })
  }

  // Swapped content (the view, the ticket) enters with a short rise once hydrated; the server HTML
  // is always drawn in place.
  const enterFrom = hydrated ? PANEL_ENTER : false

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="sp-seat-map">
        <div className="sp-booking grid" data-testid="space-seat-map-view">
          <div aria-live="polite" className="sr-only">
            {selectedUnit
              ? `${selectedUnit.label} selected, ${STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}.`
              : ''}
          </div>
          <div className="span-7 sp-booking__map" data-ui="">
            <div className="sp-booking__bar">
              <div role="group" aria-label="View switcher" className="sp-switch">
                <Link
                  href={gridHref}
                  scroll={false}
                  prefetch={false}
                  onClick={(event) => handleSwitchView('grid', event)}
                  aria-current={view === 'grid' ? 'page' : undefined}
                  className="sp-switch__opt"
                >
                  {view === 'grid' ? (
                    <motion.span
                      layoutId="sp-switch-pill"
                      className="sp-switch__pill"
                      transition={RING_SPRING}
                    />
                  ) : null}
                  <span className="sp-switch__text">Seat map</span>
                </Link>
                <Link
                  href={listHref}
                  scroll={false}
                  prefetch={false}
                  onClick={(event) => handleSwitchView('list', event)}
                  aria-current={view === 'list' ? 'page' : undefined}
                  className="sp-switch__opt"
                >
                  {view === 'list' ? (
                    <motion.span
                      layoutId="sp-switch-pill"
                      className="sp-switch__pill"
                      transition={RING_SPRING}
                    />
                  ) : null}
                  <span className="sp-switch__text">Accessible list</span>
                </Link>
              </div>
              <AnimatePresence initial={false}>
                {view === 'grid' ? (
                  <motion.div
                    key="legend"
                    className="sp-legend-box"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8, transition: { duration: 0.12 } }}
                    transition={PANEL_SPRING}
                  >
                    <SeatLegend />
                  </motion.div>
                ) : null}
              </AnimatePresence>
              {selectedUnit ? (
                <a
                  href="#selected-unit-ticket"
                  onClick={(event) => {
                    event.preventDefault()
                    scrollToTicket()
                  }}
                  className="sp-skip-ticket"
                >
                  Jump to {selectedUnit.label} ticket
                </a>
              ) : null}
              {refreshControl}
            </div>

            <motion.div
              key={view}
              className="sp-canvas"
              data-view={view}
              initial={enterFrom}
              animate={{ opacity: 1, y: 0 }}
              transition={PANEL_SPRING}
            >
              {view === 'grid' ? (
                zones.length === 0 ? (
                  <p className="muted">No zones in this seat map.</p>
                ) : (
                  zones.map((zone) => (
                    <ZonePlan
                      key={zone.id}
                      zone={zone}
                      renderUnit={renderTile}
                      selectedUnitId={selectedUnitId}
                    />
                  ))
                )
              ) : (
                <SpaceUnitList
                  zones={zones}
                  selectedUnitId={selectedUnitId}
                  onSelectUnit={handleSelectUnit}
                />
              )}
            </motion.div>
          </div>

          {allUnits.length > 0 && (
            <aside
              id="selected-unit-ticket"
              ref={panelRef}
              tabIndex={-1}
              className="span-4 sp-booking__panel start-9"
              aria-label="Selected unit"
              data-ui=""
            >
              {selectedUnit ? (
                <motion.div
                  key={selectedUnit.id}
                  data-testid="selected-unit-panel"
                  className="sp-ticket"
                  initial={enterFrom}
                  animate={{ opacity: 1, y: 0 }}
                  transition={PANEL_SPRING}
                >
                  <div className="sp-ticket__head">
                    <p className="sp-ticket__zone">{selectedZone?.name ?? 'Zone'}</p>
                    <p className="sp-ticket__title">
                      <span className="sr-only">Selected Unit: </span>
                      {selectedUnit.label}
                    </p>
                    <span
                      className="sp-ticket__state"
                      data-state={selectedUnit.seatState}
                    >
                      <StateMark state={selectedUnit.seatState} />
                      {STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}
                    </span>
                  </div>

                  <dl className="sp-ticket__specs">
                    <div>
                      <dt>Type</dt>
                      <dd>
                        {TYPE_LABELS[selectedUnit.unitType] ?? selectedUnit.unitType}
                      </dd>
                    </div>
                    <div>
                      <dt>Capacity</dt>
                      <dd>
                        {selectedUnit.capacity ?? 1}{' '}
                        {(selectedUnit.capacity ?? 1) === 1 ? 'person' : 'people'}
                      </dd>
                    </div>
                    <div>
                      <dt>Host-updated</dt>
                      <dd>
                        <FreshnessBadge date={selectedUnit.hostUpdatedAt} omitPrefix />
                      </dd>
                    </div>
                  </dl>

                  {!isOpen ? (
                    <div data-testid="selected-unit-space-closed" className="sp-note">
                      <p>
                        <b>This Space is closed now.</b> You can review seats and
                        amenities; reservations open during operating hours.
                      </p>
                      <Link href={DISCOVERY_HREF} className="link sp-inline-link">
                        Explore other spaces
                      </Link>
                    </div>
                  ) : selectedUnit.seatState === 'available' ? (
                    <div
                      data-testid="selected-unit-hold-action"
                      className="sp-ticket__action"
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
                          packages={holdPanelConfig.packages}
                          overtimeRatePhp={holdPanelConfig.overtimeRatePhp}
                          allowsOpenTime={holdPanelConfig.allowsOpenTime}
                          openTimeRatePhp={holdPanelConfig.openTimeRatePhp}
                        />
                      ) : (
                        ((selectedUnit.id === initialSelectedUnitId
                          ? selectedUnitActionSlot
                          : undefined) ?? (
                          <p className="muted">Ready for reservation hold.</p>
                        ))
                      )}
                    </div>
                  ) : (
                    <p className="sp-note" data-state={selectedUnit.seatState}>
                      {selectedUnit.label} is{' '}
                      <b>
                        {STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}
                      </b>{' '}
                      right now, so it can&apos;t be held. Pick an Available unit.
                    </p>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  className={cn('sp-ticket', 'sp-ticket--empty')}
                  initial={enterFrom}
                  animate={{ opacity: 1, y: 0 }}
                  transition={PANEL_SPRING}
                >
                  <p className="sp-ticket__title">Choose a unit on the map</p>
                  <p className="sp-ticket__hint">
                    Pick an Available unit to see its details and hold it.
                  </p>
                </motion.div>
              )}
            </aside>
          )}

          {selectedUnit ? (
            <div className="sp-mobile-ticket-bar" data-testid="mobile-selected-unit-bar">
              <div className="sp-mobile-ticket-bar__info">
                <span className="sp-mobile-ticket-bar__label">{selectedUnit.label}</span>
                <span className="sp-ticket__state" data-state={selectedUnit.seatState}>
                  <StateMark state={selectedUnit.seatState} />
                  {STATE_LABELS[selectedUnit.seatState] ?? selectedUnit.seatState}
                </span>
              </div>
              <button
                type="button"
                onClick={scrollToTicket}
                className="btn btn--primary sp-mobile-ticket-bar__cta"
              >
                {isOpen && selectedUnit.seatState === 'available'
                  ? `Hold ${selectedUnit.label}`
                  : 'View details'}
              </button>
            </div>
          ) : null}
        </div>
      </LayoutGroup>
    </MotionConfig>
  )
}
