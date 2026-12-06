'use client'

import type { RefObject } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

import { HOST_SPRING } from './host-motion'

export interface VerifiedEditWarningDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  /** Where focus goes when the dialog closes: the form's "Save changes" button. */
  returnFocusTo: RefObject<HTMLElement | null>
}

/**
 * The warning before a Host saves a new name, address or map pin for a Verified
 * Space, which sends it back to Pending verification (V6, STORY-20 design §3, D-079).
 * The AlertDialog traps focus while open. Escape and "Cancel" close it without
 * saving, and focus returns to "Save changes" (design §3, Accessibility).
 */
export function VerifiedEditWarningDialog({
  open,
  onOpenChange,
  onConfirm,
  returnFocusTo,
}: VerifiedEditWarningDialogProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <MotionConfig reducedMotion="user">
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent
          finalFocus={returnFocusTo}
          className="max-w-lg rounded-[20px] border border-[#173c2d]/16 bg-white p-0 text-[#173c2d] shadow-[0_24px_60px_-24px_rgba(16,43,32,0.34)]"
        >
          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                key="verified-edit-warning-panel"
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.97, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }
                }
                transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
                className="flex flex-col gap-5 p-6"
              >
                <AlertDialogHeader className="items-start space-y-2.5 text-left">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-11 items-center justify-center rounded-[12px] border border-[#b79248]/40 bg-[#faf3de] text-[#8c691c]"
                  >
                    <AlertTriangle className="size-5" />
                  </span>
                  <AlertDialogTitle className="font-heading text-[22px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                    Send Space back to Pending verification?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-[15px] leading-relaxed text-[#3c4d41]">
                    Changing the name, address or pin hides this Space until it&apos;s
                    verified again. Existing holds keep running.
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <ul className="grid gap-2 rounded-[12px] border border-[#173c2d]/12 bg-[#f8f9f3] p-4 text-[14px] text-[#173c2d]">
                  <li className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0 text-[#8c691c]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>Triggers re-verification:</strong> Space name, street
                      address, and map pin.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong>Stays Verified:</strong> Description, operating hours, wait
                      window, price tier, photos, and tags.
                    </span>
                  </li>
                </ul>

                <AlertDialogFooter className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <AlertDialogCancel className="wq-hs-btn wq-hs-btn--outline mt-0">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onConfirm}
                    className="wq-hs-btn wq-hs-btn--primary"
                  >
                    Save and send for review
                  </AlertDialogAction>
                </AlertDialogFooter>
              </motion.div>
            )}
          </AnimatePresence>
        </AlertDialogContent>
      </AlertDialog>
    </MotionConfig>
  )
}
