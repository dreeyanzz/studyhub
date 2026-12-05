'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { PencilLine, Star } from 'lucide-react'

import {
  editReviewAction,
  postReviewAction,
} from '@/app/(discovery)/spaces/[spaceId]/actions'
import { ReviewForm, type ReviewFormValues } from '@/components/review/review-form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

export type ReviewDialogProps =
  | {
      mode: 'create'
      spaceId: string
      spaceName: string
      reservationId: string
    }
  | {
      mode: 'edit'
      spaceId: string
      spaceName: string
      reviewId: string
      initialValues: ReviewFormValues
    }

/**
 * Leave a review and Edit your review from reservation history or /seeker
 * (STORY-16 design §3 Screen 4, TSK-16.4, RV1/RV2, D-081, D-087, STORY-17).
 *
 * Reuses STORY-13's `ReviewForm` and its Server Actions inside the shared focus-trapped
 * `Dialog` with smooth GPU-accelerated `AnimatePresence` transitions (respecting
 * `prefers-reduced-motion`). On success it closes, refreshes the page, and announces
 * the outcome in an `aria-live="polite"` region.
 */
export function ReviewDialog(props: ReviewDialogProps) {
  const { mode, spaceId, spaceName } = props
  const router = useRouter()
  const shouldReduce = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  const triggerLabel = mode === 'create' ? 'Leave a review' : 'Edit your review'
  const title = `${triggerLabel} — ${spaceName}`
  const testIdSuffix = props.mode === 'create' ? props.reservationId : props.reviewId

  return (
    <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
      <span
        role="status"
        aria-live="polite"
        data-testid="review-live-status"
        className="sr-only"
      >
        {announcement}
      </span>

      <Button
        type="button"
        variant="outline"
        data-testid={`${mode === 'create' ? 'leave-review' : 'edit-review'}-${testIdSuffix}`}
        onClick={() => {
          setAnnouncement('')
          setOpen(true)
        }}
        // `shrink` overrides Button's `shrink-0`, so the label wraps inside its card
        // instead of being clipped at 360 px with text at 200% (design §3 Accessibility).
        className={cn(
          'h-auto min-h-12 max-w-full min-w-12 shrink rounded-[10px] px-4 py-2 text-sm font-semibold whitespace-normal transition-[background-color,border-color,transform] duration-150 hover:-translate-y-px',
          mode === 'create'
            ? 'border-[#215c3f]/28 bg-[#e5eddc] text-[#173c2d] hover:border-[#215c3f] hover:bg-[#d9e7cb]'
            : 'border-[#173c2d]/24 bg-white text-[#173c2d] hover:border-[#215c3f] hover:bg-[#eff4e8]',
        )}
      >
        {mode === 'create' ? (
          <Star className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
        ) : (
          <PencilLine className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
        )}
        <span>{triggerLabel}</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[20px] border-[#173c2d]/18 bg-white p-0 text-[#173c2d] sm:max-w-2xl">
          <DialogHeader className="border-b border-[#173c2d]/12 bg-[#f8f9f3] px-6 py-5 text-left">
            <DialogTitle className="font-heading text-xl font-semibold tracking-[-0.02em] wrap-anywhere text-[#173c2d]">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#3c4d41]">
              {mode === 'create'
                ? 'Rate your checked-in visit so other Seekers know what to expect.'
                : 'Update your ratings or comment, then save your changes.'}
            </DialogDescription>
          </DialogHeader>

          <AnimatePresence mode="wait">
            {open && (
              <motion.div
                key={`review-form-${testIdSuffix}`}
                initial={shouldReduce ? false : { opacity: 0, y: 10, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduce ? undefined : { opacity: 0, y: 6, scale: 0.99 }}
                transition={
                  shouldReduce
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 360, damping: 28 }
                }
                className="px-6 py-5"
              >
                <ReviewForm
                  mode={mode}
                  action={mode === 'create' ? postReviewAction : editReviewAction}
                  spaceId={spaceId}
                  reservationId={
                    props.mode === 'create' ? props.reservationId : undefined
                  }
                  reviewId={props.mode === 'edit' ? props.reviewId : undefined}
                  initialValues={props.mode === 'edit' ? props.initialValues : undefined}
                  onCancel={() => setOpen(false)}
                  onSuccess={(message) => {
                    setOpen(false)
                    setAnnouncement(message)
                    router.refresh()
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </DialogContent>
      </Dialog>
    </div>
  )
}
