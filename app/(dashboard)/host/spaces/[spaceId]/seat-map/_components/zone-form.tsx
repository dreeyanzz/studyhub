'use client'

import Link from 'next/link'
import { useActionState, useEffect, useId, useRef } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'

import { createZone, renameZone, type SeatMapActionState } from '../actions'

type ZoneFormProps = {
  spaceId: string
  /** Called once the zone is saved, with its id and its name as saved. */
  onDone?: (zone: { id: string; name: string }) => void
  /** Shows a Cancel button that closes the form without saving. */
  onCancel?: () => void
  cancelHref?: string
  shouldFocus?: boolean
} & (
  | { mode: 'add'; /** Where the new zone goes: after the last one. */ position: number }
  | { mode: 'rename'; zone: { id: string; name: string } }
)

/**
 * Adds a zone or renames one (STORY-07 design §3, STORY-17).
 * Styled onto the light Worq kit with 48px inputs and emerald/outline actions.
 */
export function ZoneForm(props: ZoneFormProps) {
  const action = props.mode === 'add' ? createZone : renameZone
  const [state, formAction, pending] = useActionState<SeatMapActionState, FormData>(
    action,
    {},
  )
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const onDoneRef = useRef(props.onDone)
  useEffect(() => {
    onDoneRef.current = props.onDone
  })

  useEffect(() => {
    if (props.shouldFocus !== false) {
      inputRef.current?.focus()
    }
  }, [props.shouldFocus])

  useEffect(() => {
    const zone = state.success ? (state.data as { id?: string; name?: string }) : null
    if (zone?.id) onDoneRef.current?.({ id: zone.id, name: zone.name ?? '' })
  }, [state])

  const nameError = state.fieldErrors?.name?.[0]
  const savedName =
    typeof state.values?.name === 'string'
      ? state.values.name
      : props.mode === 'rename'
        ? props.zone.name
        : ''

  return (
    <form action={formAction} className="flex w-full flex-col gap-3.5">
      {!pending && state.formError && !nameError && (
        <Alert
          variant="destructive"
          className="rounded-[12px] border border-[#ad2929]/45 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
        >
          <AlertDescription className="text-[14px] text-[#7a1a12]">
            {state.formError}
          </AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="spaceId" value={props.spaceId} />
      {props.mode === 'add' ? (
        <input type="hidden" name="position" value={props.position} />
      ) : (
        <input type="hidden" name="zoneId" value={props.zone.id} />
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor={inputId} className="text-[14px] font-semibold text-[#173c2d]">
          {props.mode === 'add' ? 'New zone name' : `New name for ${props.zone.name}`}
        </Label>
        <input
          ref={inputRef}
          id={inputId}
          name="name"
          key={savedName}
          defaultValue={savedName}
          maxLength={60}
          required
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${inputId}-error` : undefined}
          placeholder={props.mode === 'add' ? 'Quiet desks' : undefined}
          className="wq-op-input"
        />
        {nameError && (
          <p id={`${inputId}-error`} className="text-[14px] font-medium text-[#7a1a12]">
            {nameError}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="submit"
          aria-disabled={pending ? 'true' : undefined}
          className="wq-hs-btn wq-hs-btn--primary"
        >
          {pending ? 'Saving…' : props.mode === 'add' ? 'Add zone' : 'Save name'}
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
