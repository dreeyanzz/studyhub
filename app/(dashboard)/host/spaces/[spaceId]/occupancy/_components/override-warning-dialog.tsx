'use client'

import { AlertTriangle } from 'lucide-react'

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
import { getOverrideCopy } from '@/lib/occupancy/override'
import type { ExpectedReservationStatus, UnitState } from '@/lib/validation/occupancy'

export interface OverrideWarningDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unitLabel: string
  currentStatus: ExpectedReservationStatus
  targetState: UnitState
  isSubmitting?: boolean
  onConfirm: () => void
}

/**
 * Confirmation dialog for overriding active Seeker holds or ending occupied visits
 * (STORY-12 design §3, STORY-17, Moves R5, R9, R11, D-050).
 *
 * Styled onto the light Worq kit with crisp 1px hairlines, terracotta caution callout,
 * and 48px accessible actions naming the exact target state.
 */
export function OverrideWarningDialog({
  open,
  onOpenChange,
  unitLabel,
  currentStatus,
  targetState,
  isSubmitting = false,
  onConfirm,
}: OverrideWarningDialogProps) {
  const copy = getOverrideCopy(currentStatus, targetState)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-[20px] border border-[#173c2d]/18 bg-[#ffffff] p-6 text-[#173c2d] shadow-xl">
        <AlertDialogHeader className="gap-3 text-left">
          <div className="inline-flex size-10 items-center justify-center rounded-[10px] border border-[#ad2929]/30 bg-[#fdf3f2] text-[#7a1a12]">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>
          <AlertDialogTitle className="font-heading text-[22px] font-semibold tracking-tight text-[#173c2d]">
            {copy.title}
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3 text-[15px] leading-relaxed text-[#3c4d41]">
            <span className="block rounded-[10px] border border-[#173c2d]/13 bg-[#f8f9f3] px-3.5 py-2 font-mono text-[13px] font-medium text-[#173c2d]">
              Unit: {unitLabel}
            </span>
            <span className="block">{copy.description}</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2 gap-2.5 sm:justify-end">
          <AlertDialogCancel
            disabled={isSubmitting}
            className="min-h-12 rounded-[10px] border border-[#173c2d]/24 bg-[#ffffff] px-4 text-[15px] font-semibold text-[#173c2d] hover:bg-[#eff4e8]"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isSubmitting}
            focusableWhenDisabled
            onClick={onConfirm}
            className="min-h-12 rounded-[10px] border border-[#ad2929] bg-[#9e241b] px-4 text-[15px] font-semibold text-[#f8f9f3] hover:bg-[#7a1a12]"
          >
            {copy.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
