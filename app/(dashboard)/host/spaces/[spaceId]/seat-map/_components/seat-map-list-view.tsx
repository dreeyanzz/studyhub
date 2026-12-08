'use client'

import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  describeCell,
  findFirstAvailableCell,
  getZoneRowCount,
  nextSuggestedLabel,
  type SeatMapZone,
} from '@/lib/seat-map/grid'

import { HostStateMark } from '../../_components/host-spatial-grid'
import { moveZoneDown, moveZoneDownForm, moveZoneUp, moveZoneUpForm } from '../actions'
import { ConfirmRemoval, type RemovalTarget } from './confirm-removal'
import { UnitForm, unitTypeNames } from './unit-form'
import { ZoneForm } from './zone-form'

const seatStateNames: Record<string, string> = {
  available: 'Available',
  pending_payment: 'Pending payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

export type SeatMapListViewProps = {
  spaceId: string
  zones: SeatMapZone[]
  confirm: RemovalTarget | null
  baseHref: string
}

/**
 * The Host's accessible list view alternative for the seat map builder (STORY-07 design §3,
 * STORY-17, TSK-07.7, SRS §3.2.2).
 *
 * Offers every builder action (add/edit/move/delete unit and zone) operable via standard
 * HTML forms and keyboard alone (Tab, Enter, Space), and works before JavaScript loads.
 */
export function SeatMapListView({
  spaceId,
  zones,
  confirm,
  baseHref,
}: SeatMapListViewProps): ReactNode {
  const router = useRouter()
  const [announcement, setAnnouncement] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const focusAfterSave = useRef<string[]>([])
  const removing = useRef<RemovalTarget | null>(null)
  const editing = useRef<{ id: string; zoneId: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const allUnits = zones.flatMap((z) => z.units)
  const listHref = `${baseHref}?view=list`

  useEffect(() => {
    const target = removing.current
    if (!target || confirm) return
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
    focusAfterSave.current =
      target.kind === 'unit'
        ? [`zone-heading-${target.zoneId}`]
        : [...zones.map((zone) => `zone-heading-${zone.id}`), 'add-zone-heading']
    router.replace(listHref, { scroll: false })
  }, [confirm, zones, listHref, router])

  useEffect(() => {
    const target = editing.current
    if (!target) return
    const newZone = zones.find((zone) => zone.units.some((unit) => unit.id === target.id))
    if (!newZone || newZone.id === target.zoneId) return
    editing.current = null
    const unit = newZone.units.find((u) => u.id === target.id)
    setAnnouncement(`Moved ${unit?.label ?? 'the unit'} to ${newZone.name}.`)
    focusAfterSave.current = [`unit-heading-${target.id}`]
  }, [zones])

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

  function moveZone(zone: SeatMapZone, direction: 'up' | 'down') {
    setError(null)
    startTransition(async () => {
      try {
        const res = await (direction === 'up' ? moveZoneUp : moveZoneDown)(
          spaceId,
          zone.id,
        )
        if (res.success) {
          setAnnouncement(`Moved ${zone.name} ${direction}.`)
          focusAfterSave.current = [
            `move-${direction}-${zone.id}`,
            `move-${direction === 'up' ? 'down' : 'up'}-${zone.id}`,
            `zone-heading-${zone.id}`,
          ]
        } else {
          setError(
            res.formError ??
              Object.values(res.fieldErrors ?? {})[0]?.[0] ??
              'We could not save that change. Please try again.',
          )
        }
      } catch {
        setError('We could not save that change. Check your connection and try again.')
      }
    })
  }

  if (zones.length === 0) {
    return (
      <div className="space-y-6">
        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>
        <div className="wq-hs-panel border-dashed p-6 text-center sm:p-8">
          <p className="text-[15px] text-[#3c4d41]">
            No zones yet. Start with one, like &ldquo;Quiet desks&rdquo;.
          </p>
          <div className="mx-auto mt-5 max-w-md text-left">
            <ZoneForm
              mode="add"
              spaceId={spaceId}
              position={0}
              shouldFocus={false}
              onDone={(created) => {
                setAnnouncement(`Added ${created.name}.`)
                focusAfterSave.current = [`zone-heading-${created.id}`]
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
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
      <div className="space-y-5">
        {zones.map((zone, zoneIndex) => {
          if (confirm?.kind === 'zone' && confirm.id === zone.id) {
            return (
              <ConfirmRemoval
                key={`confirm-zone-${zone.id}`}
                spaceId={spaceId}
                target={confirm}
                cancelHref={listHref}
                onSubmitted={(target) => {
                  removing.current = target
                }}
              />
            )
          }

          const count = zone.units.length
          const sortedUnits = [...zone.units].sort((a, b) =>
            a.row !== b.row ? a.row - b.row : a.col - b.col,
          )
          const freeCell = findFirstAvailableCell(zone.units, 1, zone.id) ?? {
            row: getZoneRowCount(zone.units),
            col: 0,
          }
          const nextLabel = nextSuggestedLabel(allUnits, 'seat')

          return (
            <section
              key={zone.id}
              aria-labelledby={`zone-heading-${zone.id}`}
              className="wq-hs-panel space-y-4 p-4 text-[#173c2d] sm:p-5"
            >
              {/* Zone Header and actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#173c2d]/13 pb-3.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2
                    id={`zone-heading-${zone.id}`}
                    tabIndex={-1}
                    className="font-heading text-[20px] font-semibold wrap-anywhere text-[#173c2d]"
                  >
                    {zone.name}
                  </h2>
                  <span className="font-mono text-[13px] text-[#3c4d41] tabular-nums">
                    ({count} {count === 1 ? 'unit' : 'units'})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <form
                    action={moveZoneUpForm}
                    onSubmit={(e) => {
                      e.preventDefault()
                      moveZone(zone, 'up')
                    }}
                    className="inline"
                  >
                    <input type="hidden" name="spaceId" value={spaceId} />
                    <input type="hidden" name="zoneId" value={zone.id} />
                    <button
                      id={`move-up-${zone.id}`}
                      type="submit"
                      disabled={zoneIndex === 0 || isPending}
                      aria-label={`Move ${zone.name} up`}
                      className="wq-hs-btn wq-hs-btn--outline px-2.5 disabled:opacity-40"
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </button>
                  </form>

                  <form
                    action={moveZoneDownForm}
                    onSubmit={(e) => {
                      e.preventDefault()
                      moveZone(zone, 'down')
                    }}
                    className="inline"
                  >
                    <input type="hidden" name="spaceId" value={spaceId} />
                    <input type="hidden" name="zoneId" value={zone.id} />
                    <button
                      id={`move-down-${zone.id}`}
                      type="submit"
                      disabled={zoneIndex === zones.length - 1 || isPending}
                      aria-label={`Move ${zone.name} down`}
                      className="wq-hs-btn wq-hs-btn--outline px-2.5 disabled:opacity-40"
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </button>
                  </form>

                  <details
                    id={`rename-details-${zone.id}`}
                    className="group relative inline-block open:w-full"
                  >
                    <summary className="wq-hs-action-link list-none px-2.5 [&::-webkit-details-marker]:hidden">
                      Rename<span className="sr-only"> {zone.name}</span>
                    </summary>
                    <div className="mt-2 w-full max-w-80 rounded-[14px] border border-[#173c2d]/16 bg-[#f8f9f3] p-4">
                      <ZoneForm
                        mode="rename"
                        spaceId={spaceId}
                        zone={zone}
                        shouldFocus={false}
                        onCancel={() => {
                          const el = document.getElementById(
                            `rename-details-${zone.id}`,
                          ) as HTMLDetailsElement | null
                          if (el) el.open = false
                        }}
                        onDone={(renamed) => {
                          const el = document.getElementById(
                            `rename-details-${zone.id}`,
                          ) as HTMLDetailsElement | null
                          if (el) el.open = false
                          setAnnouncement(`Renamed zone to ${renamed.name}.`)
                          focusAfterSave.current = [`zone-heading-${zone.id}`]
                        }}
                        cancelHref={listHref}
                      />
                    </div>
                  </details>

                  <Link
                    href={`${listHref}&delete-zone=${zone.id}#confirm`}
                    className="wq-hs-action-link wq-hs-action-link--danger px-2.5"
                  >
                    Delete<span className="sr-only"> {zone.name}</span>
                  </Link>
                </div>
              </div>

              {/* Units List */}
              {count === 0 ? (
                <p className="text-[15px] text-[#3c4d41]">
                  This zone has no units. Use the form below to add one.
                </p>
              ) : (
                <ul
                  aria-label={`Units in ${zone.name}`}
                  className="m-0 list-none space-y-3 p-0"
                >
                  {sortedUnits.map((unit) => {
                    if (confirm?.kind === 'unit' && confirm.id === unit.id) {
                      return (
                        <li key={unit.id}>
                          <ConfirmRemoval
                            spaceId={spaceId}
                            target={confirm}
                            cancelHref={listHref}
                            onSubmitted={(target) => {
                              removing.current = target
                            }}
                          />
                        </li>
                      )
                    }

                    return (
                      <li key={unit.id}>
                        <article
                          id={`unit-${unit.id}`}
                          aria-labelledby={`unit-heading-${unit.id}`}
                          className="space-y-3 rounded-[14px] border border-[#173c2d]/13 bg-[#f8f9f3] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <h3
                                  id={`unit-heading-${unit.id}`}
                                  tabIndex={-1}
                                  className="font-heading text-[18px] font-semibold wrap-anywhere text-[#173c2d]"
                                >
                                  {unit.label}
                                </h3>
                                <span
                                  className="wq-op-state-pill"
                                  data-state={unit.seatState}
                                >
                                  <HostStateMark state={unit.seatState} />
                                  <span>
                                    {seatStateNames[unit.seatState] ?? unit.seatState}
                                  </span>
                                </span>
                              </div>
                              <p className="text-[14px] wrap-anywhere text-[#3c4d41]">
                                {unitTypeNames[unit.unitType]}
                                {unit.unitType === 'room' &&
                                  unit.capacity !== null &&
                                  ` · Capacity: ${unit.capacity} people`}
                                {` · ${describeCell(unit.row, unit.col, unit.colSpan)}`}
                                {` · ${
                                  unit.colSpan === 1
                                    ? '1 cell wide'
                                    : `${unit.colSpan} cells wide`
                                }`}
                                {` · State: ${
                                  seatStateNames[unit.seatState] ?? unit.seatState
                                }`}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`${listHref}&remove=${unit.id}#confirm`}
                                className="wq-hs-action-link wq-hs-action-link--danger px-3"
                              >
                                Remove<span className="sr-only"> {unit.label}</span>
                              </Link>
                            </div>
                          </div>

                          <details
                            id={`edit-details-${unit.id}`}
                            className="group"
                            onSubmit={() => {
                              editing.current = { id: unit.id, zoneId: zone.id }
                            }}
                          >
                            <summary className="wq-hs-btn wq-hs-btn--outline list-none [&::-webkit-details-marker]:hidden">
                              Edit<span className="sr-only"> {unit.label}</span>
                            </summary>
                            <div className="mt-3 border-t border-[#173c2d]/13 pt-4">
                              <UnitForm
                                mode="edit"
                                spaceId={spaceId}
                                zoneId={zone.id}
                                zones={zones}
                                unit={unit}
                                showCoordinates
                                onCancel={() => {
                                  const el = document.getElementById(
                                    `edit-details-${unit.id}`,
                                  ) as HTMLDetailsElement | null
                                  if (el) el.open = false
                                }}
                                onDone={(saved) => {
                                  const el = document.getElementById(
                                    `edit-details-${unit.id}`,
                                  ) as HTMLDetailsElement | null
                                  if (el) el.open = false
                                  editing.current = null
                                  setAnnouncement(`Saved ${saved.label}.`)
                                  focusAfterSave.current = [`unit-heading-${saved.id}`]
                                }}
                                cancelHref={listHref}
                              />
                            </div>
                          </details>
                        </article>
                      </li>
                    )
                  })}
                </ul>
              )}

              {/* Add a unit to this zone */}
              <details
                id={`add-unit-details-${zone.id}`}
                open={count === 0}
                className="rounded-[14px] border border-dashed border-[#173c2d]/22 bg-[#f8f9f3]/75 p-4"
              >
                <summary className="inline-flex min-h-12 cursor-pointer items-center text-[15px] font-semibold text-[#173c2d] hover:text-[#215c3f]">
                  Add a unit to {zone.name}
                </summary>
                <div className="mt-3 max-w-lg">
                  <UnitForm
                    mode="add"
                    spaceId={spaceId}
                    zoneId={zone.id}
                    zones={zones}
                    defaultRow={freeCell.row}
                    defaultCol={freeCell.col}
                    defaultLabel={nextLabel}
                    defaultType="seat"
                    showCoordinates
                    onDone={(created) => {
                      setAnnouncement(`Added ${created.label} to ${zone.name}.`)
                      focusAfterSave.current = [`unit-heading-${created.id}`]
                    }}
                  />
                </div>
              </details>
            </section>
          )
        })}
      </div>

      {/* Page ends with Add a zone form (design §3) */}
      <section
        aria-labelledby="add-zone-heading"
        className="wq-hs-panel space-y-3 p-5 text-[#173c2d]"
      >
        <h2
          id="add-zone-heading"
          className="font-heading text-[20px] font-semibold text-[#173c2d]"
        >
          Add a zone
        </h2>
        <p className="text-[15px] text-[#3c4d41]">
          Zones group your units, like &ldquo;Quiet desks&rdquo;.
        </p>
        <div className="max-w-md">
          <ZoneForm
            mode="add"
            spaceId={spaceId}
            position={zones.length}
            shouldFocus={false}
            onDone={(created) => {
              setAnnouncement(`Added ${created.name}.`)
              focusAfterSave.current = [`zone-heading-${created.id}`]
            }}
          />
        </div>
      </section>
    </div>
  )
}
