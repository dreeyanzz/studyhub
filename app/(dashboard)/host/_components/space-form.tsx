'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertTriangle, Building2, Clock, Loader2, MapPin, Save } from 'lucide-react'
import { z } from 'zod'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import { geocodeCebuAddress, reverseGeocodeCebuPin } from '@/lib/geo/nominatim'
import type { Database } from '@/lib/supabase/database.types'
import { WAIT_WINDOW_OPTIONS } from '@/lib/validation/reservation'
import type { PriceTier } from '@/lib/validation/search'
import {
  spaceIdSchema,
  spaceSchema,
  type SpaceField,
  type SpaceInput,
} from '@/lib/validation/space'

import type { SpaceFormState, SpaceFormValues } from '../actions'
import { HostMotionStack, HostMotionTile } from './host-motion'
import { MapPinPicker } from './map-pin-picker'
import { SpaceFormField } from './space-form-field'
import { VerifiedEditWarningDialog } from './verified-edit-warning-dialog'

type SpaceAction = (state: SpaceFormState, formData: FormData) => Promise<SpaceFormState>

type SpaceFormProps =
  | { mode: 'create'; action: SpaceAction }
  | {
      mode: 'edit'
      action: SpaceAction
      spaceId: string
      initialValues: SpaceFormValues
      /** The saved status. A Verified Space warns before an identity edit (V6). */
      spaceStatus?: SpaceStatus
    }

type SpaceStatus = Database['public']['Enums']['space_status']

// A saved coordinate as the schema reads a typed one: blank is no pin.
function savedCoordinate(value: string | undefined): number | undefined {
  const trimmed = (value ?? '').trim()
  return trimmed === '' ? undefined : Number(trimmed)
}

/**
 * Whether a save changes what makes a Space Verified: its name, address or map pin
 * (V6, STORY-20 design §3, D-079). Name and address compare trimmed, as the schema
 * and the database store them, and the pin compares as numbers, so "10.31570" is
 * the same pin as 10.3157. Adding or removing a pin counts as a change. Any other
 * field (description, hours, wait window, price tier) keeps the Space Verified (V4).
 */
export function identityFieldsChanged(
  saved: SpaceFormValues,
  next: Pick<SpaceInput, 'name' | 'address' | 'latitude' | 'longitude'>,
): boolean {
  return (
    (saved.name ?? '').trim() !== next.name ||
    (saved.address ?? '').trim() !== next.address ||
    savedCoordinate(saved.latitude) !== (next.latitude ?? undefined) ||
    savedCoordinate(saved.longitude) !== (next.longitude ?? undefined)
  )
}

// The four price tiers, in order, with the words Seekers see on pins and cards
// (STORY-08 design §3). One per Space, so a radio group rather than checkboxes.
const priceTierOptions: { value: PriceTier; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'budget', label: 'Budget' },
  { value: 'standard', label: 'Standard' },
  { value: 'premium', label: 'Premium' },
]

// What a new Space starts with: a one-hour wait window (D-067) and the Budget tier,
// the column's default (STORY-08 design §2).
const createDefaults: SpaceFormValues = {
  maxWaitWindowMinutes: '60',
  priceTier: 'budget',
}

/**
 * The create and edit form for a Space (STORY-05 design §3.3, STORY-17).
 * Organizes settings into three scannable Worq panels: Core identity, Operating
 * hours & pricing tier, and Location pin. spaceSchema runs here before the Server
 * Action, which runs it again. Without JavaScript the form still posts, and the
 * action's checks and RLS still apply.
 */
export function SpaceForm(props: SpaceFormProps) {
  const [state, formAction, pending] = useActionState(props.action, {})
  // What the browser check found; it replaces the server's answer until the next
  // attempt reaches the server.
  const [clientState, setClientState] = useState<SpaceFormState>()
  // What the fields show: the saved values when editing, then what the Host types.
  // Controlled, so a failed save keeps the typed values without changing an input's
  // default value, which Base UI warns about (#146). A form posted without JavaScript
  // starts from the values the action sent back.
  const [values, setValues] = useState<SpaceFormValues>(
    () =>
      state.values ??
      (props.mode === 'edit'
        ? { ...createDefaults, ...props.initialValues }
        : createDefaults),
  )
  const formRef = useRef<HTMLFormElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  // The V6 warning (STORY-20 design §3): open while the Host decides, and confirmed
  // for exactly the one submit it lets through.
  const [warningOpen, setWarningOpen] = useState(false)
  const warningConfirmed = useRef(false)
  const [geoSyncNote, setGeoSyncNote] = useState<string | null>(null)
  const [geocodingAddress, setGeocodingAddress] = useState(false)
  const [suggestedPin, setSuggestedPin] = useState<{
    label: string
    latitude: number
    longitude: number
  } | null>(null)
  const [suggestedAddress, setSuggestedAddress] = useState<string | null>(null)
  const progressLabel = useProgressiveActionLabel(pending, PROGRESSIVE_STAGES.hostSave)

  // [H1] Explicit forward geocode: runs only when the Host taps "Find on map"
  // (respects Nominatim usage policy; district fallback is offered as a suggestion,
  // never silently overwriting a hand-placed pin).
  async function handleFindOnMap() {
    const raw = (values.address ?? '').trim()
    if (raw.length < 3 || geocodingAddress) return
    setGeocodingAddress(true)
    setSuggestedPin(null)
    setGeoSyncNote(null)
    try {
      const match = await geocodeCebuAddress(raw)
      if (!match) {
        setGeoSyncNote(
          'No exact match found in Metro Cebu — click the map below to place your pin.',
        )
        return
      }
      if (match.source === 'nominatim') {
        setValues((current) => ({
          ...current,
          latitude: match.latitude.toFixed(6),
          longitude: match.longitude.toFixed(6),
        }))
        setGeoSyncNote(`Pin matched to ${match.matchedLabel}`)
      } else {
        setSuggestedPin({
          label: match.matchedLabel,
          latitude: match.latitude,
          longitude: match.longitude,
        })
      }
    } finally {
      setGeocodingAddress(false)
    }
  }

  // [H1] Reverse geocode: dropping or dragging the pin offers a suggested address
  // without overwriting floor/unit text the Host already typed.
  async function handlePinPicked(coords: { latitude: number; longitude: number }) {
    try {
      const result = await reverseGeocodeCebuPin(coords.latitude, coords.longitude)
      setSuggestedAddress(result.address)
    } catch {
      // Ignore aborts
    }
  }

  // The value and change handler that tie one field to `values`.
  function bind(field: SpaceField) {
    return {
      value: values[field] ?? '',
      onChange: (event: { target: { value: string } }) => {
        if (field === 'address') {
          setSuggestedPin(null)
        }
        setValues((current) => ({ ...current, [field]: event.target.value }))
      },
    }
  }

  // After every failed attempt, in the browser or on the server, focus moves to the
  // first field in error. It depends on the state objects, not their text, so a
  // second identical failure still moves focus.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [state, clientState])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // A second press while the first save runs does nothing.
    if (pending) {
      event.preventDefault()
      return
    }
    const data = Object.fromEntries(new FormData(event.currentTarget))
    const fields = spaceSchema.safeParse(data)
    // The edit form's hidden id comes from the server, so this only stops a
    // tampered one (design §2.4).
    const idError =
      props.mode === 'edit' && !spaceIdSchema.safeParse(data.spaceId).success
        ? 'We could not find that Space.'
        : undefined
    if (fields.success && !idError) {
      setClientState(undefined)
      const confirmed = warningConfirmed.current
      warningConfirmed.current = false
      // A Verified Space's name, address or pin change pauses for the warning first
      // (V6). Any other edit saves at once (V4). Without JavaScript there is no
      // warning, and the edit page's subtitle says what such a change does.
      if (
        props.mode === 'edit' &&
        props.spaceStatus === 'verified' &&
        !confirmed &&
        identityFieldsChanged(props.initialValues, fields.data)
      ) {
        event.preventDefault()
        setWarningOpen(true)
      }
      return
    }
    event.preventDefault()
    setClientState({
      fieldErrors: fields.success ? undefined : z.flattenError(fields.error).fieldErrors,
      formError: idError,
    })
  }

  const errors = (clientState ?? state).fieldErrors ?? {}
  // The server's message is hidden while a new attempt runs, so a repeated message
  // is inserted again and its role="alert" announces it again.
  const formError = clientState
    ? clientState.formError
    : pending
      ? undefined
      : state.formError
  const creating = props.mode === 'create'
  const descriptionLength = (values.description ?? '').length

  const willReverify =
    props.mode === 'edit' &&
    props.spaceStatus === 'verified' &&
    identityFieldsChanged(props.initialValues, {
      name: (values.name ?? '').trim(),
      address: (values.address ?? '').trim(),
      latitude: savedCoordinate(values.latitude),
      longitude: savedCoordinate(values.longitude),
    })

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      className="min-w-0"
    >
      {props.mode === 'edit' && (
        <input type="hidden" name="spaceId" value={props.spaceId} />
      )}

      <HostMotionStack className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5 sm:gap-5">
        {formError && (
          <Alert
            variant="destructive"
            className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
          >
            <AlertDescription className="text-[15px] font-medium text-[#7a1a12]">
              {formError}
            </AlertDescription>
          </Alert>
        )}

        {/* Row 1: Space identity (6 cols) + Operating hours & pricing tier (6 cols) */}
        <div className="wq-st-grid-2">
          <HostMotionTile className="card wq-hs-panel flex min-w-0 flex-col gap-2.5 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                  Space profile identity
                </h3>
                <p className="hidden text-[14px] text-[#3c4d41] sm:block">
                  Name, street address, and public Space description.
                </p>
              </div>
              <span
                aria-hidden="true"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#215c3f]/22 bg-[#eff4e8] text-[#215c3f]"
              >
                <Building2 className="size-4.5" />
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-2.5 sm:gap-3.5">
              <SpaceFormField name="name" label="Space name" errors={errors.name}>
                {(control) => (
                  <Input
                    {...control}
                    {...bind('name')}
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    className="wq-st-input shadow-none"
                  />
                )}
              </SpaceFormField>

              <SpaceFormField name="address" label="Address" errors={errors.address}>
                {(control) => (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      {...control}
                      {...bind('address')}
                      type="text"
                      autoComplete="street-address"
                      required
                      maxLength={200}
                      className="wq-st-input min-h-12 w-full shadow-none sm:flex-1"
                    />
                    <button
                      type="button"
                      disabled={
                        pending ||
                        geocodingAddress ||
                        (values.address ?? '').trim().length < 3
                      }
                      onClick={() => void handleFindOnMap()}
                      className="inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-[12px] border border-[#173c2d]/22 bg-[#f8f9f3] px-3.5 text-xs font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {geocodingAddress ? (
                        <Loader2
                          className="size-3.5 motion-safe:animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <MapPin className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                      )}
                      Find on map
                    </button>
                  </div>
                )}
              </SpaceFormField>
              {(geoSyncNote || suggestedPin || suggestedAddress) && (
                <div aria-live="polite" className="-mt-1 space-y-1.5 text-xs">
                  {geoSyncNote && <p className="text-[#215c3f]">{geoSyncNote}</p>}
                  {suggestedPin && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#215c3f]/25 bg-[#eff4e8] px-3 py-2 text-[#173c2d]">
                      <span>
                        No exact street match — closest district:{' '}
                        <strong>{suggestedPin.label}</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setValues((current) => ({
                              ...current,
                              latitude: suggestedPin.latitude.toFixed(6),
                              longitude: suggestedPin.longitude.toFixed(6),
                            }))
                            setGeoSyncNote(
                              `Pin placed near ${suggestedPin.label} — drag pin to fine-tune.`,
                            )
                            setSuggestedPin(null)
                          }}
                          className="inline-flex min-h-12 items-center rounded-md bg-[#215c3f] px-3.5 text-xs font-semibold text-white hover:bg-[#173c2d]"
                        >
                          Move pin here
                        </button>
                        <button
                          type="button"
                          onClick={() => setSuggestedPin(null)}
                          className="inline-flex min-h-12 items-center px-2 text-xs font-medium text-[#3c4d41] underline hover:text-[#173c2d]"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  )}
                  {suggestedAddress && (
                    <div
                      data-testid="detected-from-pin-cue"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#215c3f]/25 bg-[#eff4e8] px-3 py-2 text-[#173c2d]"
                    >
                      <span>
                        Detected from pin: <strong>{suggestedAddress}</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setValues((current) => ({
                              ...current,
                              address: suggestedAddress,
                            }))
                            setSuggestedAddress(null)
                            setGeoSyncNote(
                              'Address updated from pin — add floor/unit if needed.',
                            )
                          }}
                          className="inline-flex min-h-12 items-center rounded-md bg-[#215c3f] px-3.5 text-xs font-semibold text-white hover:bg-[#173c2d]"
                        >
                          Use this address
                        </button>
                        <button
                          type="button"
                          onClick={() => setSuggestedAddress(null)}
                          className="inline-flex min-h-12 items-center px-2 text-xs font-medium text-[#3c4d41] underline hover:text-[#173c2d]"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <SpaceFormField
                name="description"
                label="Description"
                hint={`Optional, up to 2,000 characters (${descriptionLength.toLocaleString()} / 2,000).`}
                errors={errors.description}
              >
                {(control) => (
                  <textarea
                    {...control}
                    {...bind('description')}
                    rows={3}
                    maxLength={2000}
                    className="wq-st-textarea"
                  />
                )}
              </SpaceFormField>
            </div>
          </HostMotionTile>

          <HostMotionTile className="card wq-hs-panel flex min-w-0 flex-col gap-2.5 p-3.5 sm:gap-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                  Hours and pricing tier
                </h3>
                <p className="hidden text-[14px] text-[#3c4d41] sm:block">
                  Daily operating window, travel hold limit, and discovery price tier.
                </p>
              </div>
              <span
                aria-hidden="true"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#215c3f]/22 bg-[#eff4e8] text-[#215c3f]"
              >
                <Clock className="size-4.5" />
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-2 sm:gap-3.5">
              <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3.5">
                <SpaceFormField
                  name="opensAt"
                  label="Opening time"
                  hint="The same hours apply every day."
                  errors={errors.opensAt}
                >
                  {(control) => (
                    <Input
                      {...control}
                      {...bind('opensAt')}
                      type="time"
                      required
                      className="wq-st-input shadow-none"
                    />
                  )}
                </SpaceFormField>
                {/* D-027: no rule compares the two times, so the hint explains both cases. */}
                <SpaceFormField
                  name="closesAt"
                  label="Closing time"
                  hint="Pick earlier than opening for after midnight, or match both for 24 hours."
                  errors={errors.closesAt}
                >
                  {(control) => (
                    <Input
                      {...control}
                      {...bind('closesAt')}
                      type="time"
                      required
                      className="wq-st-input shadow-none"
                    />
                  )}
                </SpaceFormField>
              </div>

              <SpaceFormField
                name="maxWaitWindowMinutes"
                label="Longest wait window"
                hint="Seekers can ask you to keep a paid unit for up to this long while they travel."
                errors={errors.maxWaitWindowMinutes}
              >
                {(control) => (
                  <select
                    {...control}
                    {...bind('maxWaitWindowMinutes')}
                    className="wq-st-select"
                  >
                    {WAIT_WINDOW_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </SpaceFormField>

              {/* One tier per Space (STORY-08 design §3). ARIA puts the invalid state on the
                  radiogroup, not on each radio (as in RegisterForm). tabIndex={-1} allows
                  the error-focus effect to programmatically focus the fieldset if invalid. */}
              <fieldset
                role="radiogroup"
                tabIndex={-1}
                aria-labelledby="space-priceTier-legend"
                aria-invalid={errors.priceTier?.[0] ? true : undefined}
                aria-describedby={
                  [
                    'space-priceTier-hint',
                    errors.priceTier?.[0] && 'space-priceTier-error',
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined
                }
                className="flex min-w-0 flex-col gap-2 outline-none"
              >
                <legend
                  id="space-priceTier-legend"
                  className="mb-1 text-[14px] leading-snug font-semibold text-[#173c2d]"
                >
                  Price tier
                </legend>
                {/* Columns are at least 8.5rem wide, so they grow with the text: with text at
                    200% on a 360 px screen the tiers stack one per row (#373). */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))]">
                  {priceTierOptions.map((option) => (
                    <label
                      key={option.value}
                      data-selected={values.priceTier === option.value}
                      className="wq-st-chip items-center text-[14px] font-medium"
                    >
                      <input
                        type="radio"
                        name="priceTier"
                        value={option.value}
                        checked={values.priceTier === option.value}
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            priceTier: event.target.value,
                          }))
                        }
                        className="size-4 shrink-0 accent-[#215c3f]"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
                <p id="space-priceTier-hint" className="text-[14px] text-[#3c4d41]">
                  Seekers see this on your map pin and can filter by it.
                </p>
                {errors.priceTier?.[0] && (
                  <p
                    id="space-priceTier-error"
                    className="text-[14px] font-medium text-[#7a1a12]"
                  >
                    {errors.priceTier[0]}
                  </p>
                )}
              </fieldset>
            </div>
          </HostMotionTile>
        </div>

        {/* Row 2: Full-width Location pin panel */}
        <HostMotionTile className="card wq-hs-panel min-w-0 p-3.5 sm:p-5">
          {/* The map pin (STORY-08 design §3). Optional, but both or neither: the schema
              refuses one coordinate on its own. A Space with no pin is left off the map. */}
          <div data-ui="map-pin-panel" className="min-w-0">
            <fieldset className="flex min-w-0 flex-col gap-2.5 sm:gap-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <legend className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                    Map pin
                  </legend>
                  <p className="hidden text-[14px] text-[#3c4d41] sm:block">
                    Optional. Click the map or drag the pin to place your Space on the
                    discovery map. Without one, Seekers can&apos;t find your Space.
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#215c3f]/22 bg-[#eff4e8] text-[#215c3f]"
                >
                  <MapPin className="size-4.5" />
                </span>
              </div>

              <MapPinPicker
                latitude={values.latitude ?? ''}
                longitude={values.longitude ?? ''}
                onChange={({ latitude, longitude }) =>
                  setValues((current) => ({ ...current, latitude, longitude }))
                }
                onPinPicked={(coords) => void handlePinPicked(coords)}
                latitudeErrors={errors.latitude}
                longitudeErrors={errors.longitude}
                disabled={pending}
              />
            </fieldset>
          </div>
        </HostMotionTile>

        {/* Bottom Save Action Bar */}
        <HostMotionTile className="flex min-w-0 flex-wrap items-center justify-between gap-3 pt-1 sm:gap-4">
          <div className="hidden min-w-0 flex-1 sm:block">
            {willReverify ? (
              <p className="inline-flex items-center gap-2 text-[14px] font-medium text-[#45360b]">
                <AlertTriangle
                  className="size-4 shrink-0 text-[#b79248]"
                  aria-hidden="true"
                />
                <span>
                  Name, address, or map pin changed. Saving prompts for re-verification
                  confirmation.
                </span>
              </p>
            ) : (
              <p className="text-[14px] text-[#3c4d41]">
                {creating
                  ? 'New Spaces enter Pending verification before appearing on the discovery map.'
                  : 'All edits validate before saving. Existing Seeker holds stay untouched.'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!creating && (
              <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                Cancel
              </Link>
            )}
            <button
              ref={submitRef}
              type="submit"
              disabled={pending}
              aria-busy={pending}
              className="wq-hs-btn wq-hs-btn--primary"
            >
              {pending ? (
                <Loader2
                  className="size-4 shrink-0 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Save className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span aria-live="polite">
                {pending ? progressLabel : creating ? 'Create Space' : 'Save changes'}
              </span>
            </button>
          </div>
        </HostMotionTile>
      </HostMotionStack>

      {props.mode === 'edit' && props.spaceStatus === 'verified' && (
        <VerifiedEditWarningDialog
          open={warningOpen}
          onOpenChange={setWarningOpen}
          returnFocusTo={submitRef}
          onConfirm={() => {
            warningConfirmed.current = true
            setWarningOpen(false)
            formRef.current?.requestSubmit()
          }}
        />
      )}
    </form>
  )
}
