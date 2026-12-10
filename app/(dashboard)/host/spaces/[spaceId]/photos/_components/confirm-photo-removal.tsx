'use client'

// STORY-11, TSK-11.2, STORY-17: In-place server confirmation panel for photo deletion (D-031, D-100).
// Triggered via ?remove=<fileName>#confirm, requiring no client dialogs (matches STORY-07).

import Link from 'next/link'
import { useActionState, useEffect, useRef, type FormEvent } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, AlertTriangle, Loader2, Trash2 } from 'lucide-react'

import { HOST_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import { Alert, AlertDescription } from '@/components/ui/alert'

import { deletePhoto, type PhotoActionState } from '../actions'

interface ConfirmPhotoRemovalProps {
  spaceId: string
  spaceName: string
  fileName: string
  photoUrl: string
  /** The photo's place in the grid, counting from 1, so the Host can tell which one. */
  position: number
  total: number
  /** When opened client-side, closes the confirmation without a server round-trip. */
  onCancel?: () => void
}

export function ConfirmPhotoRemoval({
  spaceId,
  spaceName,
  fileName,
  photoUrl,
  position,
  total,
  onCancel,
}: ConfirmPhotoRemovalProps) {
  const [state, formAction, pending] = useActionState<PhotoActionState, FormData>(
    deletePhoto,
    {},
  )
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shouldReduceMotion = useReducedMotion()

  // The page opens at #confirm; focus goes to the panel's heading, so keyboard and
  // screen reader users land on the question (matches STORY-07's ConfirmRemoval).
  useEffect(() => {
    headingRef.current?.focus()
  }, [fileName])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // A second press while the first removal runs does nothing.
    if (pending) event.preventDefault()
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence initial={false}>
        <motion.div
          key={fileName}
          id="confirm"
          role="region"
          aria-labelledby="confirm-heading"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
          transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
          className="scroll-mt-24 rounded-[20px] border border-[#ad2929]/40 bg-[#fdf3f2] p-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-[12px] border border-[#173c2d]/14 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl}
                  alt={`${spaceName}, ${position} of ${total}`}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 text-[#7a1a12]">
                  <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
                  <h2
                    id="confirm-heading"
                    ref={headingRef}
                    tabIndex={-1}
                    className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#7a1a12] outline-none"
                  >
                    Remove this photo?
                  </h2>
                </div>
                <p className="text-[15px] text-[#173c2d]">
                  Photo {position} of {total} · This photo will be removed for good.
                </p>
              </div>
            </div>

            <form
              action={formAction}
              onSubmit={onSubmit}
              className="flex min-w-0 flex-wrap items-center gap-3 lg:shrink-0"
            >
              <input type="hidden" name="spaceId" value={spaceId} />
              <input type="hidden" name="fileName" value={fileName} />
              <Link
                href={`/host/spaces/${spaceId}/photos`}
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
                disabled={pending}
                className="wq-hs-btn wq-hs-btn--danger"
              >
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Removing photo...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="size-4" aria-hidden="true" />
                    <span>Confirm removal</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {!pending && state.formError && (
            <Alert
              variant="destructive"
              className="mt-4 rounded-[12px] border border-[#ad2929]/40 bg-white text-[#7a1a12] shadow-none"
            >
              <AlertCircle className="size-4" />
              <AlertDescription className="text-[14px] font-medium text-[#7a1a12]">
                {state.formError}
              </AlertDescription>
            </Alert>
          )}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  )
}
