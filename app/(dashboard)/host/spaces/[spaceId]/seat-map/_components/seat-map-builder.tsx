'use client'

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUp,
  Armchair,
  DoorClosed,
  Move,
  Pencil,
  PersonStanding,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'

import {
  HOST_INTERACTIVE_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import {
  GRID_COLS,
  MAX_GRID_COLS,
  describeCell,
  describePlaceAction,
  getZoneColCount,
  hasCollision,
  nextSuggestedLabel,
  type SeatMapUnit,
  type SeatMapZone,
  type UnitType,
} from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'

import { HostSeatTile, HostSnapGrid } from '../../_components/host-spatial-grid'
import {
  addUnit,
  moveUnit,
  moveZoneDown,
  moveZoneUp,
  type SeatMapActionState,
} from '../actions'
import { ConfirmRemoval, type RemovalTarget } from './confirm-removal'
import { UnitForm, selectClassName, unitTypeNames } from './unit-form'
import { ZoneForm } from './zone-form'

type SeatMapBuilderProps = {
  spaceId: string
  /** The saved seat map, from getSeatMap (D-047). */
  zones: SeatMapZone[]
  /** What ?remove= or ?delete-zone= asks to remove, if it is in this Space. */
  confirm: RemovalTarget | null
  /** The page without a query, for Cancel and after a removal. */
  baseHref: string
}

/** What the Host is placing, picked from the toolbar. */
type Placing = { unitType: UnitType }

const typeIcons: Record<UnitType, typeof Armchair> = {
  seat: Armchair,
  standing_desk: PersonStanding,
  room: DoorClosed,
}

/**
 * The Host's snap-grid builder (STORY-07 design §3, STORY-17, TSK-07.6, D-062).
 *
 * Harmonized with the Worq dot-grid spatial system: crisp placement toolbar,
 * 6-column snap-grid canvas, gliding Framer Motion selection ring, and a contextual
 * inspector sidebar for Edit, Move, Remove, and Zone management.
 */
export function SeatMapBuilder({
  spaceId,
  zones,
  confirm,
  baseHref,
}: SeatMapBuilderProps) {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const [placing, setPlacing] = useState<Placing | null>(null)
  const [roomWidth, setRoomWidth] = useState('2')
  const [roomCapacity, setRoomCapacity] = useState('4')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [renamingZoneId, setRenamingZoneId] = useState<string | null>(null)
  const [addingZone, setAddingZone] = useState(zones.length === 0)
  const [announcement, setAnnouncement] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [extraRowsAdded, setExtraRowsAdded] = useState(0)
  const [extraColsAdded, setExtraColsAdded] = useState(0)
  const [clientConfirm, setClientConfirm] = useState<RemovalTarget | null>(null)
  const [pending, startTransition] = useTransition()

  const activeClientConfirm =
    clientConfirm &&
    (clientConfirm.kind === 'unit'
      ? zones.some((zone) => zone.units.some((unit) => unit.id === clientConfirm.id))
      : zones.some((zone) => zone.id === clientConfirm.id))
      ? clientConfirm
      : null
  const activeConfirm = activeClientConfirm ?? confirm

  const focusAfterSave = useRef<string[]>([])
  const panelHeading = useRef<HTMLHeadingElement>(null)
  const removing = useRef<RemovalTarget | null>(null)

  useEffect(() => {
    const target = removing.current
    if (!target || activeConfirm) return
    removing.current = null
    const stillThere =
      target.kind === 'unit'
        ? zones.some((zone) => zone.units.some((unit) => unit.id === target.id))
        : zones.some((zone) => zone.id === target.id)
    if (stillThere) return
    setAnnouncement(
      target.kind === 'unit'
        ? `Removed ${target.label} from ${target.zoneName}.`
        : `Deleted ${target.name}.`,
    )
    setSelectedId(null)
    setMoving(false)
    setEditing(false)
    focusAfterSave.current =
      target.kind === 'unit'
        ? [`zone-heading-${target.zoneId}`]
        : [...zones.map((zone) => `zone-heading-${zone.id}`), 'add-zone']
    router.replace(baseHref, { scroll: false })
  }, [activeConfirm, zones, baseHref, router])

  useEffect(() => {
    for (const id of focusAfterSave.current) {
      const element = document.getElementById(id)
      if (element && !(element as HTMLButtonElement).disabled) {
        element.focus()
        focusAfterSave.current = []
        return
      }
    }
  }, [zones])

  useEffect(() => {
    if (selectedId) panelHeading.current?.focus()
  }, [selectedId])

  const allUnits = zones.flatMap((zone) =>
    zone.units.map((unit) => ({ ...unit, zoneId: zone.id, zoneName: zone.name })),
  )
  const selected = allUnits.find((unit) => unit.id === selectedId) ?? null
  const placingSpan = placing?.unitType === 'room' ? Number(roomWidth) : 1
  const nextLabel = placing ? nextSuggestedLabel(allUnits, placing.unitType) : ''

  function save(
    task: () => Promise<SeatMapActionState>,
    onSaved: (result: SeatMapActionState) => void,
  ) {
    setError(null)
    startTransition(async () => {
      const result = await task()
      if (result.success) {
        onSaved(result)
      } else {
        const fieldError = Object.values(result.fieldErrors ?? {})[0]?.[0]
        setError(
          result.formError ??
            fieldError ??
            'We could not save that change. Please try again.',
        )
      }
    })
  }

  function startPlacing(unitType: UnitType) {
    setSelectedId(null)
    setMoving(false)
    setEditing(false)
    setError(null)
    setPlacing(placing?.unitType === unitType ? null : { unitType })
  }

  function place(zone: SeatMapZone, row: number, col: number) {
    if (!placing) return
    const label = nextLabel
    const unitType = placing.unitType
    save(
      () =>
        addUnit({
          spaceId,
          zoneId: zone.id,
          unitType,
          label,
          capacity: unitType === 'room' ? roomCapacity : null,
          row,
          col,
          colSpan: placingSpan,
        }),
      (result) => {
        setAnnouncement(
          `Placed ${label} at ${describeCell(row, col, placingSpan).toLowerCase()} in ${zone.name}.`,
        )
        const created = result.data as { id?: string } | undefined
        if (created?.id) focusAfterSave.current = [`unit-${created.id}`]
      },
    )
  }

  function moveTo(zone: SeatMapZone, row: number, col: number) {
    if (!selected) return
    const unit = selected
    save(
      () =>
        moveUnit({
          spaceId,
          unitId: unit.id,
          zoneId: zone.id,
          row,
          col,
          colSpan: unit.colSpan,
        }),
      () => {
        setMoving(false)
        setAnnouncement(
          `Moved ${unit.label} to ${describeCell(row, col, unit.colSpan).toLowerCase()} in ${zone.name}.`,
        )
        focusAfterSave.current = [`unit-${unit.id}`]
      },
    )
  }

  function moveZone(zone: SeatMapZone, direction: 'up' | 'down') {
    save(
      () =>
        (direction === 'up' ? moveZoneUp : moveZoneDown)({ spaceId, zoneId: zone.id }),
      () => {
        setAnnouncement(`Moved ${zone.name} ${direction}.`)
        focusAfterSave.current = [
          `zone-${direction}-${zone.id}`,
          `zone-${direction === 'up' ? 'down' : 'up'}-${zone.id}`,
          `zone-heading-${zone.id}`,
        ]
      },
    )
  }

  function selectUnit(unit: SeatMapUnit) {
    setPlacing(null)
    setMoving(false)
    setEditing(false)
    setError(null)
    setSelectedId(unit.id === selectedId ? null : unit.id)
  }

  function closePanel() {
    if (selected) focusAfterSave.current = [`unit-${selected.id}`]
    setSelectedId(null)
    setMoving(false)
    setEditing(false)
    requestAnimationFrame(() => {
      const id = focusAfterSave.current[0]
      if (id) document.getElementById(id)?.focus()
      focusAfterSave.current = []
    })
  }

  function renderUnit(unit: SeatMapUnit): ReactNode {
    const isSelected = unit.id === selectedId
    return (
      <button
        type="button"
        id={`unit-${unit.id}`}
        aria-pressed={isSelected}
        onClick={() => selectUnit(unit)}
        className="flex h-full w-full rounded-[8px] p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
      >
        <HostSeatTile unit={unit} interactive className="h-full w-full" />
      </button>
    )
  }

  function renderEmptyCell({
    zoneId,
    row,
    col,
  }: {
    zoneId: string
    row: number
    col: number
  }) {
    const zone = zones.find((z) => z.id === zoneId)
    if (!zone) return null
    const gap = <div aria-hidden="true" className="wq-op-cell-empty" />

    const zoneMaxCols = Math.min(
      MAX_GRID_COLS,
      getZoneColCount(zone.units) + extraColsAdded + (placing || moving ? 1 : 0),
    )

    if (moving && selected) {
      const candidate = { id: selected.id, row, col, colSpan: selected.colSpan }
      if (col + selected.colSpan > zoneMaxCols || hasCollision(candidate, zone.units))
        return gap
      return (
        <button
          type="button"
          disabled={pending}
          onClick={() => moveTo(zone, row, col)}
          className="wq-op-cell-action"
          aria-label={`Move ${selected.label} to row ${row + 1}, column ${col + 1} in ${zone.name}`}
        >
          <Move className="size-4" aria-hidden="true" />
        </button>
      )
    }

    if (placing) {
      if (
        col + placingSpan > zoneMaxCols ||
        hasCollision({ row, col, colSpan: placingSpan }, zone.units)
      ) {
        return gap
      }
      return (
        <button
          type="button"
          id={`place-${zone.id}-${row}-${col}`}
          disabled={pending}
          onClick={() => place(zone, row, col)}
          className="wq-op-cell-action"
          aria-label={describePlaceAction(row, col, zone.name)}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      )
    }

    return gap
  }

  function renderZoneActions(zone: SeatMapZone): ReactNode {
    const index = zones.findIndex((z) => z.id === zone.id)
    const count = zone.units.length
    return (
      <>
        <span className="font-mono text-[13px] font-medium text-[#3c4d41] tabular-nums">
          {count} {count === 1 ? 'unit' : 'units'}
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            id={`zone-up-${zone.id}`}
            aria-label={`Move ${zone.name} up`}
            disabled={index === 0 || pending}
            onClick={() => moveZone(zone, 'up')}
            className="wq-hs-btn wq-hs-btn--outline px-2.5 disabled:opacity-40"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            id={`zone-down-${zone.id}`}
            aria-label={`Move ${zone.name} down`}
            disabled={index === zones.length - 1 || pending}
            onClick={() => moveZone(zone, 'down')}
            className="wq-hs-btn wq-hs-btn--outline px-2.5 disabled:opacity-40"
          >
            <ArrowDown className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-expanded={renamingZoneId === zone.id}
            onClick={() => setRenamingZoneId(renamingZoneId === zone.id ? null : zone.id)}
            className="wq-hs-action-link px-2.5"
          >
            Rename<span className="sr-only"> {zone.name}</span>
          </button>
          <Link
            href={`${baseHref}?delete-zone=${zone.id}#confirm`}
            scroll={false}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              ) {
                return
              }
              event.preventDefault()
              setClientConfirm({
                kind: 'zone',
                id: zone.id,
                name: zone.name,
                unitCount: zone.units.length,
              })
            }}
            className="wq-hs-action-link wq-hs-action-link--danger px-2.5"
          >
            Delete<span className="sr-only"> {zone.name}</span>
          </Link>
        </div>
        {renamingZoneId === zone.id && (
          <div className="mt-2 basis-full rounded-[12px] border border-[#173c2d]/15 bg-[#ffffff] p-4">
            <ZoneForm
              mode="rename"
              spaceId={spaceId}
              zone={zone}
              onCancel={() => setRenamingZoneId(null)}
              onDone={(saved) => {
                setRenamingZoneId(null)
                setAnnouncement(`Renamed the zone to ${saved.name}.`)
                focusAfterSave.current = [`zone-heading-${zone.id}`]
              }}
            />
          </div>
        )}
        {count === 0 && (
          <p className="basis-full text-[14px] text-[#3c4d41]">
            No units yet. Pick a type above, then tap a cell.
          </p>
        )}
      </>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-4 sm:gap-6">
        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>

        {/* Spatial Tool Palette */}
        <section
          aria-labelledby="toolbar-heading"
          data-ui="seat-map-toolbar"
          className="wq-hs-panel grid gap-3 p-4 sm:gap-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3
              id="toolbar-heading"
              className="font-heading text-[18px] font-semibold tracking-tight text-[#173c2d]"
            >
              Add to the map
            </h3>
            <span className="font-mono text-[13px] text-[#3c4d41]">
              {placing
                ? `Placing ${nextLabel} — tap a highlighted cell`
                : 'Select a tool to place units or create a zone'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {(Object.keys(unitTypeNames) as UnitType[]).map((unitType) => {
              const Icon = typeIcons[unitType]
              const active = placing?.unitType === unitType
              return (
                <motion.button
                  key={unitType}
                  type="button"
                  aria-pressed={active}
                  disabled={zones.length === 0}
                  whileHover={
                    shouldReduceMotion || zones.length === 0 ? undefined : { y: -1 }
                  }
                  whileTap={
                    shouldReduceMotion || zones.length === 0 ? undefined : { scale: 0.97 }
                  }
                  transition={HOST_INTERACTIVE_SPRING}
                  onClick={() => startPlacing(unitType)}
                  className={cn(
                    'wq-hs-btn disabled:cursor-not-allowed disabled:opacity-45',
                    active ? 'wq-hs-btn--primary' : 'wq-hs-btn--outline',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{unitTypeNames[unitType]}</span>
                </motion.button>
              )
            })}
            <button
              type="button"
              id="add-zone"
              aria-expanded={addingZone}
              onClick={() => setAddingZone(!addingZone)}
              className={cn(
                'wq-hs-btn',
                addingZone ? 'wq-hs-btn--primary' : 'wq-hs-btn--outline',
              )}
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span>Zone</span>
            </button>
            {zones.length > 0 && (
              <>
                <button
                  type="button"
                  data-testid="seat-map-add-row"
                  onClick={() => {
                    setExtraRowsAdded((n) => Math.min(n + 1, 20))
                    setAnnouncement('Added an extra row to the seat map.')
                  }}
                  className="wq-hs-btn wq-hs-btn--outline"
                >
                  <Plus className="size-4 shrink-0" aria-hidden="true" />
                  <span>Add row</span>
                </button>
                <button
                  type="button"
                  data-testid="seat-map-add-col"
                  disabled={zones.every(
                    (z) => getZoneColCount(z.units) + extraColsAdded >= MAX_GRID_COLS,
                  )}
                  onClick={() => {
                    setExtraColsAdded((n) => Math.min(n + 1, MAX_GRID_COLS - GRID_COLS))
                    setAnnouncement('Added an extra column to the seat map.')
                  }}
                  className="wq-hs-btn wq-hs-btn--outline disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Plus className="size-4 shrink-0" aria-hidden="true" />
                  <span>Add column</span>
                </button>
              </>
            )}
          </div>

          <AnimatePresence initial={false}>
            {placing?.unitType === 'room' ? (
              <motion.div
                key="room-settings"
                initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={HOST_SPRING}
                className="grid max-w-md gap-4 rounded-[12px] border border-[#173c2d]/13 bg-[#f8f9f3] p-4 sm:grid-cols-2"
              >
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="room-width"
                    className="text-[14px] font-medium text-[#173c2d]"
                  >
                    Room width
                  </Label>
                  <select
                    id="room-width"
                    className={selectClassName}
                    value={roomWidth}
                    onChange={(event) => setRoomWidth(event.target.value)}
                  >
                    <option value="2">2 cells</option>
                    <option value="3">3 cells</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="room-capacity"
                    className="text-[14px] font-medium text-[#173c2d]"
                  >
                    Capacity (people)
                  </Label>
                  <input
                    id="room-capacity"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={50}
                    value={roomCapacity}
                    onChange={(event) => setRoomCapacity(event.target.value)}
                    className="wq-op-input"
                  />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {placing && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#215c3f]/25 bg-[#eff4e8] px-4 py-2.5">
              <p className="text-[15px] text-[#173c2d]">
                Tap an empty cell to place <strong>{nextLabel}</strong>. You can change
                its label after.
              </p>
              <button
                type="button"
                onClick={() => setPlacing(null)}
                className="wq-hs-btn wq-hs-btn--outline"
              >
                Done placing
              </button>
            </div>
          )}

          {zones.length === 0 && (
            <p className="text-[15px] text-[#3c4d41]">
              Start with a zone, like &ldquo;Quiet desks&rdquo;.
            </p>
          )}

          <AnimatePresence initial={false}>
            {addingZone ? (
              <motion.div
                key="add-zone-box"
                initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={HOST_SPRING}
                className="max-w-md rounded-[14px] border border-[#173c2d]/15 bg-[#f8f9f3] p-4"
              >
                <ZoneForm
                  mode="add"
                  spaceId={spaceId}
                  position={zones.length}
                  onCancel={zones.length === 0 ? undefined : () => setAddingZone(false)}
                  onDone={(saved) => {
                    setAddingZone(false)
                    setAnnouncement(`Added the zone ${saved.name}.`)
                    focusAfterSave.current = [`zone-heading-${saved.id}`]
                  }}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          {error && (
            <Alert
              variant="destructive"
              className="rounded-[14px] border border-[#ad2929]/45 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
            >
              <AlertDescription className="text-[15px] text-[#7a1a12]">
                {error}
              </AlertDescription>
            </Alert>
          )}
        </section>

        {/* Two-column Workbench: Snap-Grid Canvas + Contextual Inspector */}
        <div className="wq-op-console">
          {/* The canvas sits on a sage stage (Luke's #496), with the state legend that used to
              sit in the page's summary panel. */}
          <div data-ui="seat-map-canvas" className="wq-ws-stage">
            {zones.length > 0 ? (
              <HostSnapGrid
                zones={zones}
                selectedUnitId={selectedId}
                extraRows={(placing || moving ? 1 : 0) + extraRowsAdded}
                extraCols={extraColsAdded}
                layoutGroupId="host-builder-grid"
                renderUnit={renderUnit}
                renderEmptyCell={renderEmptyCell}
                renderZoneActions={renderZoneActions}
              />
            ) : (
              <div className="wq-op-canvas py-12 text-center">
                <p className="text-[15px] text-[#3c4d41]">
                  Create your first zone above to unlock the 6-column snap grid.
                </p>
              </div>
            )}
          </div>

          <aside
            aria-label="Unit inspector"
            data-ui="seat-map-inspector"
            className="grid gap-4"
          >
            <AnimatePresence mode="wait" initial={false}>
              {activeConfirm ? (
                <ConfirmRemoval
                  key={`${activeConfirm.kind}-${activeConfirm.id}`}
                  spaceId={spaceId}
                  target={activeConfirm}
                  cancelHref={baseHref}
                  onCancel={
                    activeClientConfirm ? () => setClientConfirm(null) : undefined
                  }
                  onSubmitted={(target) => {
                    removing.current = target
                  }}
                />
              ) : selected ? (
                <motion.section
                  key={`inspector-${selected.id}`}
                  aria-labelledby="unit-panel-heading"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={HOST_SPRING}
                  className="wq-hs-panel grid gap-4 p-4 text-[#173c2d] sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2 rounded-[12px] bg-[#f8f9f3] p-3.5">
                    <div className="space-y-1">
                      <h3
                        id="unit-panel-heading"
                        ref={panelHeading}
                        tabIndex={-1}
                        className="font-heading text-[18px] leading-tight font-semibold wrap-anywhere text-[#173c2d]"
                      >
                        {selected.label}
                      </h3>
                      <p className="text-[14px] wrap-anywhere text-[#3c4d41]">
                        {unitTypeNames[selected.unitType]}
                        {selected.unitType === 'room' &&
                          `, for ${selected.capacity} people, ${selected.colSpan} cells wide`}
                        {' · '}
                        {selected.zoneName},{' '}
                        {describeCell(
                          selected.row,
                          selected.col,
                          selected.colSpan,
                        ).toLowerCase()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closePanel}
                      className="wq-hs-btn wq-hs-btn--outline px-3"
                    >
                      <X className="size-4" aria-hidden="true" />
                      <span>
                        Close<span className="sr-only"> {selected.label}</span>
                      </span>
                    </button>
                  </div>

                  {moving ? (
                    <div className="grid gap-3 rounded-[12px] border border-[#215c3f]/25 bg-[#eff4e8] p-4">
                      <p className="text-[15px] text-[#173c2d]">
                        Tap an empty cell, in any zone, to move{' '}
                        <strong>{selected.label}</strong> there.
                      </p>
                      <div>
                        <button
                          type="button"
                          onClick={() => setMoving(false)}
                          className="wq-hs-btn wq-hs-btn--outline"
                        >
                          Cancel move
                        </button>
                      </div>
                    </div>
                  ) : editing ? (
                    <UnitForm
                      spaceId={spaceId}
                      zoneId={selected.zoneId}
                      unit={selected}
                      onCancel={() => setEditing(false)}
                      onDone={(saved) => {
                        setEditing(false)
                        setAnnouncement(`Saved ${saved.label}.`)
                        focusAfterSave.current = [`unit-${saved.id}`]
                      }}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="wq-hs-btn wq-hs-btn--outline"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                        <span>
                          Edit<span className="sr-only"> {selected.label}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoving(true)
                          setAnnouncement(`Tap an empty cell to move ${selected.label}.`)
                        }}
                        className="wq-hs-btn wq-hs-btn--outline"
                      >
                        <Move className="size-4" aria-hidden="true" />
                        <span>
                          Move<span className="sr-only"> {selected.label}</span>
                        </span>
                      </button>
                      <Link
                        href={`${baseHref}?remove=${selected.id}#confirm`}
                        scroll={false}
                        onClick={(event) => {
                          if (
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey ||
                            event.button !== 0
                          ) {
                            return
                          }
                          event.preventDefault()
                          setClientConfirm({
                            kind: 'unit',
                            id: selected.id,
                            label: selected.label,
                            zoneId: selected.zoneId,
                            zoneName: selected.zoneName,
                          })
                        }}
                        className="wq-hs-action-link wq-hs-action-link--danger px-3"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                        <span>
                          Remove<span className="sr-only"> {selected.label}</span>
                        </span>
                      </Link>
                    </div>
                  )}
                </motion.section>
              ) : (
                <motion.div
                  key="inspector-empty"
                  initial={shouldReduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                  className="wq-hs-panel grid gap-3 p-4 text-[#173c2d] sm:p-6"
                >
                  <h3 className="font-heading text-[18px] font-semibold tracking-tight text-[#173c2d]">
                    Unit inspector
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#3c4d41]">
                    Select any tile on the snap grid to rename it, adjust room capacity,
                    move it to another cell, or remove it.
                  </p>
                  <p className="font-mono text-[13px] text-[#3c4d41]">
                    Grid: 6 columns · min 48px touch cells
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </aside>
        </div>
      </div>
    </MotionConfig>
  )
}
