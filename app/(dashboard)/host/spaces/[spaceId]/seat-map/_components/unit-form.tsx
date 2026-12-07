'use client'

import Link from 'next/link'
import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import type { SeatMapUnit, SeatMapZone, UnitType } from '@/lib/seat-map/grid'

import { addUnit, updateUnit, type SeatMapActionState } from '../actions'

/** Worq 48px native select styling shared with SeatMapBuilder (STORY-17, D-031). */
export const selectClassName = 'wq-op-select'

export const unitTypeNames: Record<UnitType, string> = {
  seat: 'Seat',
  standing_desk: 'Standing desk',
  room: 'Whole room',
}

/** What a control needs to be tied to its label and its error. */
type FieldControlProps = {
  id: string
  name: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
}

type BaseUnitFormProps = {
  spaceId: string
  zoneId: string
  zones?: SeatMapZone[]
  showCoordinates?: boolean
  /** Called once the unit is saved, with its id and its label as saved. */
  onDone?: (unit: { id: string; label: string }) => void
  onCancel?: () => void
  cancelHref?: string
}

type EditUnitFormProps = BaseUnitFormProps & {
  mode?: 'edit'
  unit: SeatMapUnit
}

type AddUnitFormProps = BaseUnitFormProps & {
  mode: 'add'
  unit?: never
  defaultLabel?: string
  defaultType?: UnitType
  defaultRow?: number
  defaultCol?: number
}

export type UnitFormProps = EditUnitFormProps | AddUnitFormProps

/**
 * Adds or edits a unit's label, type, coordinates, and a whole room's capacity and width
 * (STORY-07 design §3, STORY-17).
 */
export function UnitForm(props: UnitFormProps) {
  const isEdit = props.mode !== 'add'
  const action = isEdit ? updateUnit : addUnit
  const [state, formAction, pending] = useActionState<SeatMapActionState, FormData>(
    action,
    {},
  )
  const submittedType =
    typeof state.values?.unitType === 'string'
      ? (state.values.unitType as UnitType)
      : undefined
  const [userType, setUserType] = useState<UnitType | null>(null)
  const unitType: UnitType =
    userType ??
    submittedType ??
    (isEdit ? props.unit.unitType : (props.defaultType ?? 'seat'))
  const id = useId()
  const onDoneRef = useRef(props.onDone)
  useEffect(() => {
    onDoneRef.current = props.onDone
  })

  useEffect(() => {
    const saved = state.success ? (state.data as { id?: string; label?: string }) : null
    if (saved?.id) onDoneRef.current?.({ id: saved.id, label: saved.label ?? '' })
  }, [state])

  const errors = state.fieldErrors ?? {}
  const fieldError = (name: string) => errors[name]?.[0]
  const isRoom = unitType === 'room'
  const value = (name: string, fallback: string) =>
    typeof state.values?.[name] === 'string'
      ? (state.values[name] as string)
      : typeof state.values?.[name] === 'number'
        ? String(state.values[name])
        : fallback

  const defaultLabel = isEdit ? props.unit.label : (props.defaultLabel ?? '')
  const initialRow = isEdit ? props.unit.row : (props.defaultRow ?? 0)
  const initialCol = isEdit ? props.unit.col : (props.defaultCol ?? 0)
  const initialCapacity = isEdit ? String(props.unit.capacity ?? 4) : '4'
  const initialColSpan = isEdit
    ? String(props.unit.unitType === 'room' ? props.unit.colSpan : 2)
    : '2'

  function field(
    name: string,
    label: string,
    control: (aria: FieldControlProps) => ReactNode,
  ) {
    const error = fieldError(name)
    return (
      <div className="flex flex-col gap-2">
        <Label
          htmlFor={`${id}-${name}`}
          className="text-[14px] font-semibold text-[#173c2d]"
        >
          {label}
        </Label>
        {control({
          id: `${id}-${name}`,
          name,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': error ? `${id}-${name}-error` : undefined,
        })}
        {error && (
          <p
            id={`${id}-${name}-error`}
            className="text-[14px] font-medium text-[#7a1a12]"
          >
            {error}
          </p>
        )}
      </div>
    )
  }

  const shownFieldErrors = [
    'label',
    'unitType',
    'capacity',
    'colSpan',
    'row',
    'col',
    'zoneId',
  ]
  const formError =
    state.formError &&
    !shownFieldErrors.some((name) => fieldError(name) === state.formError)
      ? state.formError
      : undefined

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {!pending && formError && (
        <Alert
          variant="destructive"
          className="rounded-[12px] border border-[#ad2929]/45 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
        >
          <AlertDescription className="text-[14px] text-[#7a1a12]">
            {formError}
          </AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="spaceId" value={props.spaceId} />
      {isEdit && <input type="hidden" name="unitId" value={props.unit.id} />}

      {props.zones && props.zones.length > 1 ? (
        field('zoneId', 'Zone', (aria) => (
          <select
            {...aria}
            className={selectClassName}
            defaultValue={value('zoneId', props.zoneId)}
          >
            {props.zones!.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        ))
      ) : (
        <input type="hidden" name="zoneId" value={props.zoneId} />
      )}

      {props.showCoordinates ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {field('row', 'Row', (aria) => (
            <select
              key={`row-${value('row', String(initialRow))}`}
              {...aria}
              className={selectClassName}
              defaultValue={value('row', String(initialRow))}
            >
              {Array.from({ length: 50 }, (_, i) => (
                <option key={i} value={i}>
                  Row {i + 1}
                </option>
              ))}
            </select>
          ))}
          {field('col', 'Column', (aria) => (
            <select
              key={`col-${value('col', String(initialCol))}`}
              {...aria}
              className={selectClassName}
              defaultValue={value('col', String(initialCol))}
            >
              {Array.from({ length: 6 }, (_, i) => (
                <option key={i} value={i}>
                  Column {i + 1}
                </option>
              ))}
            </select>
          ))}
        </div>
      ) : (
        <>
          <input type="hidden" name="row" value={initialRow} />
          <input type="hidden" name="col" value={initialCol} />
        </>
      )}

      {field('label', 'Label', (aria) => (
        <input
          key={`label-${value('label', defaultLabel)}`}
          {...aria}
          defaultValue={value('label', defaultLabel)}
          maxLength={12}
          required
          className="wq-op-input"
        />
      ))}

      {field('unitType', 'Type', (aria) => (
        <select
          {...aria}
          className={selectClassName}
          value={unitType}
          onChange={(event) => setUserType(event.target.value as UnitType)}
        >
          {(Object.keys(unitTypeNames) as UnitType[]).map((type) => (
            <option key={type} value={type}>
              {unitTypeNames[type]}
            </option>
          ))}
        </select>
      ))}

      {isRoom ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {field('capacity', 'Capacity (people)', (aria) => (
            <input
              key={`capacity-${value('capacity', initialCapacity)}`}
              {...aria}
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              defaultValue={value('capacity', initialCapacity)}
              required
              className="wq-op-input"
            />
          ))}
          {field('colSpan', 'Width', (aria) => (
            <select
              key={`span-${value('colSpan', initialColSpan)}`}
              {...aria}
              className={selectClassName}
              defaultValue={value('colSpan', initialColSpan)}
            >
              <option value="2">2 cells</option>
              <option value="3">3 cells</option>
            </select>
          ))}
        </div>
      ) : (
        <>
          <input type="hidden" name="colSpan" value={1} />
          <noscript>
            <div className="rounded-[10px] border border-dashed border-[#173c2d]/22 p-3 text-[13px] text-[#3c4d41]">
              If selecting Whole room without JavaScript, submit the form to enter room
              capacity and width.
            </div>
          </noscript>
        </>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="submit"
          aria-disabled={pending ? 'true' : undefined}
          className="wq-hs-btn wq-hs-btn--primary"
        >
          {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add unit'}
        </button>
        {props.onCancel && (
          <button
            type="button"
            onClick={props.onCancel}
            className="wq-hs-btn wq-hs-btn--outline"
          >
            Cancel
          </button>
        )}
        {!props.onCancel && props.cancelHref && (
          <Link href={props.cancelHref} className="wq-hs-btn wq-hs-btn--outline">
            Cancel
          </Link>
        )}
      </div>
    </form>
  )
}
