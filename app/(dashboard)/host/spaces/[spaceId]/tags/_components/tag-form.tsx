'use client'

import Link from 'next/link'
import { useActionState, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  CheckCircle2,
  PlugZap,
  Plus,
  Save,
  Sparkles,
  Volume2,
  Wifi,
  Wind,
  X,
  type LucideIcon,
} from 'lucide-react'

import {
  HOST_INTERACTIVE_SPRING,
  HOST_SPRING,
  HostMotionStack,
  HostMotionTile,
} from '@/app/(dashboard)/host/_components/host-motion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { spaceTagsSchema } from '@/lib/validation/tags'

import { saveSpaceTagsAction, type SpaceTagsState } from '../actions'

/** One row of public.curated_tags, as the page reads it (STORY-08 design §2). */
export type CuratedTagOption = {
  id: string
  category: string
  label: string
  description: string | null
}

// The four curated categories, in the order the form shows them, with the heading
// for each (STORY-08 design §3). Hours, price tier and unit type are not tags: they
// come from the Space and its units.
const categories: { id: string; heading: string; icon: LucideIcon }[] = [
  { id: 'wifi', heading: 'Wi-Fi', icon: Wifi },
  { id: 'power', heading: 'Power outlets', icon: PlugZap },
  { id: 'noise', heading: 'Noise level', icon: Volume2 },
  { id: 'ac', heading: 'Air conditioning', icon: Wind },
]

const MAX_CUSTOM_TAGS = 10

type TagFormProps = {
  spaceId: string
  catalog: CuratedTagOption[]
  initialCuratedTagIds: string[]
  initialCustomTagNames: string[]
}

/**
 * The Host's tagging form (STORY-08 design §3, STORY-17): tactile 48px curated
 * amenity chips grouped by category, cleanly separated from display-only custom
 * tags with live count feedback and Framer Motion spring micro-interactions.
 */
export function TagForm({
  spaceId,
  catalog,
  initialCuratedTagIds,
  initialCustomTagNames,
}: TagFormProps) {
  const shouldReduceMotion = useReducedMotion()
  const [dirty, setDirty] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [state, formAction, pending] = useActionState<SpaceTagsState, FormData>(
    saveSpaceTagsAction,
    {},
  )
  const [lastState, setLastState] = useState(state)
  if (state !== lastState) {
    setLastState(state)
    if (state.success) {
      setDirty(false)
      setConfirmLeave(false)
    }
  }
  const [curated, setCurated] = useState(() => new Set(initialCuratedTagIds))
  const [customNames, setCustomNames] = useState(initialCustomTagNames)
  const [draft, setDraft] = useState('')
  const [draftError, setDraftError] = useState<string>()

  function toggleCurated(id: string, checked: boolean) {
    setCurated((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
    setDirty(true)
  }

  function addCustomTag() {
    const name = draft.trim()
    if (!name) {
      setDraftError('Type a tag first.')
      return
    }
    // The same rule the server applies: length, characters, at most ten, and no
    // two the same apart from capitals.
    const result = spaceTagsSchema.shape.customTagNames.safeParse([...customNames, name])
    if (!result.success) {
      setDraftError(result.error.issues[0]?.message)
      return
    }
    setCustomNames(result.data)
    setDraft('')
    setDraftError(undefined)
    setDirty(true)
  }

  function removeCustomTag(name: string) {
    setCustomNames((current) => current.filter((existing) => existing !== name))
    setDirty(true)
  }

  function onDraftKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter adds the tag instead of submitting the whole form.
    if (event.key === 'Enter') {
      event.preventDefault()
      addCustomTag()
    }
  }

  const fieldErrors = pending ? {} : (state.fieldErrors ?? {})
  const formError = pending ? undefined : state.formError
  const saved = !pending && !dirty && state.success
  const customError = draftError ?? fieldErrors.customTagNames?.[0]
  const customErrorId = 'custom-tags-error'
  const remainingCustom = Math.max(0, MAX_CUSTOM_TAGS - customNames.length)

  return (
    <MotionConfig reducedMotion="user">
      <form action={formAction} className="min-w-0">
        <input type="hidden" name="spaceId" value={spaceId} />

        <HostMotionStack className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-6">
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
          {saved && (
            <Alert
              role="status"
              className="rounded-[14px] border border-[#215c3f]/28 bg-[#e3efd6] text-[#173c2d] shadow-none"
            >
              <CheckCircle2 className="size-4 text-[#215c3f]" aria-hidden="true" />
              <AlertTitle className="text-[15px] font-semibold text-[#173c2d]">
                Tags saved.
              </AlertTitle>
            </Alert>
          )}

          {/* Zone 1: Curated Discovery Filter Tags */}
          <HostMotionTile className="grid min-w-0 gap-2.5 sm:gap-4">
            <div className="wq-hs-section-head">
              <div className="space-y-0.5 sm:space-y-1">
                <h2 id="curated-tags-heading" className="wq-hs-section-title">
                  Amenities
                </h2>
                <p className="hidden text-[16px] text-pretty text-[#3c4d41] sm:block">
                  Seekers filter by these, so tick only what&apos;s always true.
                </p>
              </div>
              <span className="wq-hs-status" data-tone="verified">
                <span className="wq-hs-status-dot" aria-hidden="true" />
                <span className="tabular-nums">
                  {curated.size} of {catalog.length} selected
                </span>
              </span>
            </div>

            {fieldErrors.curatedTagIds?.[0] && (
              <p className="text-[14px] font-medium text-[#7a1a12]">
                {fieldErrors.curatedTagIds[0]}
              </p>
            )}

            <div
              data-ui="curated-tags-grid"
              className="grid gap-2.5 md:grid-cols-2 md:gap-5"
            >
              {categories.map((category) => {
                const options = catalog.filter((tag) => tag.category === category.id)
                if (options.length === 0) return null
                const selectedInCat = options.filter((tag) => curated.has(tag.id)).length
                const CategoryIcon = category.icon
                const fillW = Math.round((selectedInCat / options.length) * 240)
                // min-w-0: a fieldset is as wide as its content by default, which made the
                // page scroll sideways at 360 px with 200% text (D-031).
                return (
                  <fieldset
                    key={category.id}
                    className="card flex min-w-0 flex-col gap-1.5 rounded-[20px] border border-[#173c2d]/13 bg-white p-3 sm:gap-3 sm:p-5"
                  >
                    <div className="grid gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CategoryIcon
                            className="size-4 shrink-0 text-[#215c3f]"
                            aria-hidden="true"
                          />
                          <legend className="px-1 text-sm font-medium">
                            {category.heading}
                          </legend>
                        </div>
                        <span className="font-mono text-[13px] font-medium text-[#3c4d41] tabular-nums">
                          {selectedInCat}/{options.length}
                        </span>
                      </div>

                      <svg
                        viewBox="0 0 240 6"
                        preserveAspectRatio="none"
                        className="hidden h-1.5 w-full overflow-hidden rounded-full bg-[#e5eddc] sm:block"
                        role="img"
                        aria-label={`${category.heading}: ${selectedInCat} of ${options.length} options active`}
                      >
                        <rect x="0" y="0" width="240" height="6" rx="3" fill="#e5eddc" />
                        {fillW > 0 ? (
                          <rect
                            x="0"
                            y="0"
                            width={fillW}
                            height="6"
                            rx="3"
                            fill="#215c3f"
                          />
                        ) : null}
                      </svg>
                    </div>

                    <div className="grid gap-1.5 sm:gap-2.5">
                      {options.map((tag) => {
                        const isChecked = curated.has(tag.id)
                        return (
                          <motion.label
                            key={tag.id}
                            data-selected={isChecked}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                            transition={HOST_INTERACTIVE_SPRING}
                            className="wq-st-chip"
                          >
                            <input
                              type="checkbox"
                              name="curatedTagIds"
                              value={tag.id}
                              checked={isChecked}
                              onChange={(event) =>
                                toggleCurated(tag.id, event.target.checked)
                              }
                              className="mt-0.5 size-5 shrink-0 accent-[#215c3f]"
                            />
                            <span className="flex min-w-0 flex-col gap-0.5">
                              <span className="text-[14px] leading-snug font-semibold text-[#173c2d] sm:text-[15px]">
                                {tag.label}
                              </span>
                              {tag.description && (
                                <span className="text-[13px] leading-snug text-[#3c4d41] sm:text-[14px]">
                                  {tag.description}
                                </span>
                              )}
                            </span>
                          </motion.label>
                        )
                      })}
                    </div>
                  </fieldset>
                )
              })}
            </div>
          </HostMotionTile>

          {/* Zone 2: Display-Only Custom Tags */}
          <HostMotionTile className="card min-w-0 rounded-[20px] border border-[#173c2d]/13 bg-[#f8f9f3] p-3.5 sm:p-6">
            <div data-ui="custom-tags-panel" className="grid min-w-0 gap-3 sm:gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="size-4.5 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <h3
                      id="custom-tags-heading"
                      className="font-heading text-[22px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]"
                    >
                      Custom display tags
                    </h3>
                  </div>
                  {/* D-006, FR-1.3: custom tags are shown, never filtered on. */}
                  <p className="text-[15px] text-[#3c4d41]">
                    Custom tags show on your profile but aren&apos;t searchable.
                  </p>
                </div>

                <span
                  className="wq-hs-status"
                  data-tone={remainingCustom === 0 ? 'pending' : 'neutral'}
                >
                  <span className="wq-hs-status-dot" aria-hidden="true" />
                  <span className="tabular-nums">
                    {customNames.length} / {MAX_CUSTOM_TAGS} used
                  </span>
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <Label
                  htmlFor="custom-tag-draft"
                  className="text-[14px] font-semibold text-[#173c2d]"
                >
                  Add a custom tag
                </Label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Input
                    id="custom-tag-draft"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value)
                      setDraftError(undefined)
                    }}
                    onKeyDown={onDraftKeyDown}
                    maxLength={30}
                    placeholder="For example, Pet friendly"
                    aria-invalid={customError ? true : undefined}
                    aria-describedby={
                      ['custom-tag-hint', customError && customErrorId]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                    className="wq-st-input max-w-md min-w-0 flex-1 shadow-none"
                  />
                  <motion.button
                    type="button"
                    onClick={addCustomTag}
                    disabled={customNames.length >= MAX_CUSTOM_TAGS}
                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                    transition={HOST_INTERACTIVE_SPRING}
                    className="wq-hs-btn wq-hs-btn--outline"
                  >
                    <Plus className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                    <span>Add</span>
                  </motion.button>
                </div>
                <p id="custom-tag-hint" className="text-[14px] text-[#3c4d41]">
                  Up to 10 tags, 30 characters each ({remainingCustom} remaining). Press
                  Enter or Add.
                </p>
                {customError && (
                  <p
                    id={customErrorId}
                    className="text-[14px] font-medium text-[#7a1a12]"
                  >
                    {customError}
                  </p>
                )}
              </div>

              {customNames.length > 0 ? (
                <ul aria-label="Custom tags" className="flex flex-wrap gap-2.5">
                  <AnimatePresence initial={false}>
                    {customNames.map((name) => (
                      <motion.li
                        key={name}
                        layout={!shouldReduceMotion}
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }
                        }
                        transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
                        className="inline-flex min-h-12 items-center gap-1 rounded-[10px] border border-dashed border-[#173c2d]/28 bg-white pl-3.5 text-[15px] font-medium text-[#173c2d]"
                      >
                        <span className="wrap-anywhere">{name}</span>
                        <input type="hidden" name="customTagNames" value={name} />
                        <button
                          type="button"
                          onClick={() => removeCustomTag(name)}
                          aria-label={`Remove tag ${name}`}
                          className="inline-flex size-12 items-center justify-center rounded-[8px] text-[#3c4d41] transition-colors hover:bg-[#fdf3f2] hover:text-[#7a1a12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              ) : (
                <p className="rounded-[12px] border border-dashed border-[#173c2d]/20 bg-white px-4 py-3 text-[14px] text-[#3c4d41]">
                  No custom tags yet.
                </p>
              )}
            </div>
          </HostMotionTile>

          {/* Bottom Save Action Bar */}
          <HostMotionTile className="flex min-w-0 flex-wrap items-center justify-between gap-3 pt-1 sm:gap-4">
            <p className="hidden text-[14px] text-[#3c4d41] sm:block">
              {dirty
                ? 'You have unsaved tag changes.'
                : 'Tag updates apply immediately on your public Space profile.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {dirty && confirmLeave ? (
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[#ad2929]/30 bg-[#fdf3f2] px-3 py-1.5 text-[13px] text-[#7a1a12]"
                >
                  <span className="font-medium">Discard unsaved tags?</span>
                  <button
                    type="button"
                    onClick={() => setConfirmLeave(false)}
                    className="wq-hs-btn wq-hs-btn--outline min-h-11 px-3 text-[13px]"
                  >
                    Keep editing
                  </button>
                  <Link
                    href="/host/spaces"
                    className="inline-flex min-h-11 items-center rounded-[10px] bg-[#ad2929] px-3 text-[13px] font-semibold text-white hover:bg-[#8f1f1f]"
                  >
                    Leave without saving
                  </Link>
                </div>
              ) : dirty ? (
                <button
                  type="button"
                  onClick={() => setConfirmLeave(true)}
                  className="wq-hs-btn wq-hs-btn--outline"
                >
                  Discard changes
                </button>
              ) : (
                <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                  Discard changes
                </Link>
              )}
              <button
                type="submit"
                disabled={pending}
                className="wq-hs-btn wq-hs-btn--primary"
              >
                <Save className="size-4 shrink-0" aria-hidden="true" />
                <span>{pending ? 'Saving tags…' : 'Save tags'}</span>
              </button>
            </div>
          </HostMotionTile>
        </HostMotionStack>
      </form>
    </MotionConfig>
  )
}
