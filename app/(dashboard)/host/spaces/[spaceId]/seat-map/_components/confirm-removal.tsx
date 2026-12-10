'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'
import { useActionState, useEffect, useRef, type FormEvent } from 'react'

import { HOST_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import { Alert, AlertDescription } from '@/components/ui/alert'

import { deleteUnit, deleteZone, type SeatMapActionState } from '../actions'

/** What the confirmation step removes, as the page found it in this Space. */
export type RemovalTarget =
  | { kind: 'unit'; id: string; label: string; zoneId: string; zoneName: string }
  | { kind: 'zone'; id: string; name: string; unitCount: number }

type ConfirmRemovalProps = {
  spaceId: string
  target: RemovalTarget
  /** The page without ?remove= or ?delete-zone=, for Cancel. */
  cancelHref: string
  /** When opened client-side, closes the confirmation without a server round-trip. */
  onCancel?: () => void
  /**
   * Called as the form is submitted. A successful removal also removes this panel in
   * the same render (the target is gone from the refreshed page), so the caller, which
   * stays on the page, checks the result and announces it.
   */
  onSubmitted?: (target: RemovalTarget) => void
}

/**
 * The confirmation step for Remove (a unit) and Delete (a zone), STORY-07 design §3, STORY-17.
 * Styled onto the light Worq caution surface with 48px accessible Cancel and destructive actions.
 */
export function ConfirmRemoval({
  spaceId,
  target,
  cancelHref,
  onCancel,
  onSubmitted,
}: ConfirmRemovalProps) {
  const shouldReduceMotion = useReducedMotion()
  const action = target.kind === 'unit' ? deleteUnit : deleteZone
  const [state, formAction, pending] = useActionState<SeatMapActionState, FormData>(
    action,
    {},
  )
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [target.id])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (pending) {
      event.preventDefault()
      return
    }
    onSubmitted?.(target)
  }

  const question =
    target.kind === 'unit'
      ? `Remove ${target.label}?`
      : target.unitCount === 0
        ? `Delete ${target.name}?`
        : `Delete ${target.name} and its ${target.unitCount} ${
            target.unitCount === 1 ? 'unit' : 'units'
          }?`

  return (
    <motion.section
      id="confirm"
      aria-labelledby="confirm-heading"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={HOST_SPRING}
      className="space-y-4 rounded-[18px] border border-[#ad2929]/45 bg-[#fdf3f2] p-5 text-[#7a1a12]"
    >
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#ad2929]/30 bg-[#ffffff] text-[#9e241b]">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h2
            id="confirm-heading"
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-[20px] font-semibold wrap-anywhere text-[#7a1a12]"
          >
            {question}
          </h2>
          <p className="text-[15px] leading-relaxed wrap-anywhere text-[#7a1a12]/90">
            {target.kind === 'unit'
              ? `This removes ${target.label} from ${target.zoneName}. It can't be undone.`
              : "This removes the zone and every unit in it. It can't be undone."}
          </p>
        </div>
      </div>

      {!pending && state.formError && (
        <Alert
          variant="destructive"
          className="rounded-[12px] border border-[#ad2929]/45 bg-[#ffffff] text-[#7a1a12] shadow-none"
        >
          <AlertDescription className="text-[14px] text-[#7a1a12]">
            {state.formError}
          </AlertDescription>
        </Alert>
      )}

      <form action={formAction} onSubmit={onSubmit} className="flex flex-wrap gap-3">
        <input type="hidden" name="spaceId" value={spaceId} />
        <input
          type="hidden"
          name={target.kind === 'unit' ? 'unitId' : 'zoneId'}
          value={target.id}
        />
        <Link
          href={cancelHref}
          onClick={(event) => {
            if (
              !onCancel ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey ||
              event.button !== 0
            ) {
              return
            }
            event.preventDefault()
            onCancel()
          }}
          className="wq-hs-btn wq-hs-btn--outline"
        >
          Cancel
        </Link>
        <button
          type="submit"
          aria-disabled={pending ? 'true' : undefined}
          className="wq-hs-btn border border-[#ad2929] bg-[#9e241b] text-[#f8f9f3] hover:bg-[#7a1a12]"
        >
          {pending
            ? 'Removing…'
            : target.kind === 'unit'
              ? `Remove ${target.label}`
              : 'Delete zone'}
        </button>
      </form>
    </motion.section>
  )
}
