'use client'

import { useState, useTransition } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import { formatPeso } from '@/lib/reservations/format'
import { cn } from '@/lib/utils'

import { cancelHold } from '../actions'

interface CancelReservationDialogProps {
  reservationId: string
  unitLabel: string
  spaceName: string
  status: 'pending_payment' | 'reserved'
  feeAmount: number
  className?: string
}

/**
 * Prominent "Cancel Reservation" trigger + focus-trapped confirmation dialog ([S4], [O1]).
 * Prevents accidental cancellation with clear consequence copy and progressive action feedback.
 */
export function CancelReservationDialog({
  reservationId,
  unitLabel,
  spaceName,
  status,
  feeAmount,
  className,
}: CancelReservationDialogProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const shouldReduceMotion = useReducedMotion()
  const pendingLabel = useProgressiveActionLabel(
    isPending,
    PROGRESSIVE_STAGES.seekerCancel,
  )

  const isPaid = status === 'reserved'
  const fee = formatPeso(feeAmount)

  function handleConfirm() {
    startTransition(async () => {
      await cancelHold(reservationId, status)
    })
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        setOpen(next)
      }}
    >
      <a
        href={`/seeker/reservations/${reservationId}?cancel=1`}
        data-testid="cancel-reservation-trigger"
        onClick={(event) => {
          // Progressive enhancement (STORY-09 design §3): with JavaScript, open
          // the confirmation dialog; without JavaScript, follow the ?cancel=1 link.
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          ) {
            return
          }
          event.preventDefault()
          setOpen(true)
        }}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'h-auto min-h-12 max-w-full shrink rounded-xl border-[rgba(173,41,41,0.48)] bg-[#fdf3f2] px-5 py-2 text-center font-semibold whitespace-normal text-[#7a1a12] shadow-none transition-colors hover:border-[#9b241c] hover:bg-[#fae4e2] hover:text-[#7a1a12]',
          className,
        )}
      >
        {isPaid ? 'Cancel reservation' : 'Cancel hold'}
      </a>

      <AlertDialogContent className="gap-0 overflow-hidden rounded-[20px] border border-[#173c2d]/16 bg-white p-0 text-[#173c2d] shadow-hero sm:max-w-[460px]">
        <div className="flex items-start gap-4 border-b border-[#173c2d]/12 bg-[#f8f9f3] px-6 py-5">
          <div
            aria-hidden="true"
            className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-[12px] border border-[#ad2929]/30 bg-[#fdf3f2] text-[#7a1a12]"
          >
            <AlertTriangle className="size-5" />
          </div>
          <AlertDialogHeader className="min-w-0 flex-1 gap-1.5 text-left">
            <AlertDialogTitle className="font-heading text-[20px] leading-[1.2] font-semibold tracking-[-0.02em] text-[#173c2d]">
              {isPaid ? 'Cancel this reservation?' : `Cancel your hold on ${unitLabel}?`}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[14px] leading-relaxed text-[#3c4d41]">
              {isPaid
                ? `Your ${fee} reservation fee for ${unitLabel} at ${spaceName} will be forfeited, and the seat will be released immediately.`
                : `Your unpaid hold on ${unitLabel} at ${spaceName} will be released immediately. Nothing has been charged.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <AlertDialogFooter className="flex-row items-center justify-end gap-2.5 bg-white px-6 py-4">
          <AlertDialogCancel
            disabled={isPending}
            className="min-h-12 rounded-[10px] border-[#173c2d]/22 bg-white px-4 text-[14px] font-semibold text-[#173c2d] shadow-none hover:border-[#215c3f] hover:bg-[#eff4e8] hover:text-[#173c2d]"
          >
            {isPaid ? 'Keep reservation' : 'Keep hold'}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            aria-busy={isPending}
            data-testid="confirm-cancel-reservation"
            onClick={handleConfirm}
            className="min-h-12 gap-2 rounded-[10px] bg-[#9b241c] px-5 text-[14px] font-semibold text-[#f8f9f3] shadow-none hover:bg-[#7a1a12]"
          >
            {isPending ? (
              <>
                <Loader2
                  aria-hidden="true"
                  className={cn('size-4', !shouldReduceMotion && 'animate-spin')}
                />
                <span role="status" aria-live="polite">
                  {pendingLabel}
                </span>
              </>
            ) : isPaid ? (
              'Yes, cancel reservation'
            ) : (
              'Yes, cancel hold'
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
