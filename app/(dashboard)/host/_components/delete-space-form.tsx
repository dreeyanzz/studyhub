'use client'

import Link from 'next/link'
import { useActionState, useState, type FormEvent } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, Loader2, Trash2 } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'

import { deleteSpace } from '../actions'

/**
 * The confirmation on a Space's delete page (STORY-05 design §3.4, STORY-17). Only
 * pressing Delete Space posts deleteSpace. Cancel is a plain link back to /host/spaces,
 * and it comes first in the tab order.
 */
export function DeleteSpaceForm({ spaceId }: { spaceId: string }) {
  const [state, formAction, pending] = useActionState(deleteSpace, {})
  const [confirmed, setConfirmed] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // A second press while the first delete runs does nothing.
    if (pending || !confirmed) event.preventDefault()
  }

  return (
    <MotionConfig reducedMotion="user">
      <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-4">
        {/* Hidden while a new attempt runs, so a repeated message is announced again. */}
        <AnimatePresence initial={false}>
          {!pending && state.formError && (
            <motion.div
              key="delete-error"
              initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              <Alert
                variant="destructive"
                role="alert"
                className="rounded-[12px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
              >
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertDescription className="text-[14px] font-medium text-[#7a1a12]">
                  {state.formError}
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        <input type="hidden" name="spaceId" value={spaceId} />

        <label className="flex min-h-11 cursor-pointer items-start gap-2.5 rounded-[12px] border border-[#ad2929]/25 bg-[#fdf3f2] px-3.5 py-2.5 text-[14px] text-[#7a1a12]">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            disabled={pending}
            className="mt-1 size-4 shrink-0 accent-[#ad2929]"
          />
          <span>
            I understand this permanently deletes this Space, its seat map, and all
            uploaded photos.
          </span>
        </label>

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline w-full">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={pending || !confirmed}
            className="wq-hs-btn wq-hs-btn--danger w-full disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Deleting Space…</span>
              </>
            ) : (
              <>
                <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                <span>Delete Space</span>
              </>
            )}
          </button>
        </div>
      </form>
    </MotionConfig>
  )
}
