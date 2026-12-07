'use client'

import Link from 'next/link'
import { useActionState, type FormEvent } from 'react'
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
  const shouldReduceMotion = useReducedMotion()

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // A second press while the first delete runs does nothing.
    if (pending) event.preventDefault()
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

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline w-full">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={pending}
            className="wq-hs-btn wq-hs-btn--danger w-full"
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
