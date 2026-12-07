'use client'

import { useState, useTransition, type ComponentProps, type ReactNode } from 'react'
import { LogOut } from 'lucide-react'

import { signOut } from '@/app/(auth)/actions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

export interface LogoutButtonProps {
  variant?: ComponentProps<typeof Button>['variant']
  size?: ComponentProps<typeof Button>['size']
  className?: string
  title?: string
  'aria-label'?: string
  dialogTitle?: string
  dialogDescription?: string
  confirmLabel?: string
  pendingLabel?: string
  cancelLabel?: string
  defaultOpen?: boolean
  onConfirmSignOut?: () => Promise<void>
  children?: ReactNode
}

/**
 * Shared Log out trigger with a Worq-styled AlertDialog confirmation step before
 * calling `signOut` so users cannot end their session on an accidental click.
 */
export function LogoutButton({
  variant = 'outline',
  size = 'default',
  className,
  title,
  'aria-label': ariaLabel,
  dialogTitle = 'Log out of Worq?',
  dialogDescription = 'You will need to log in again to access your account.',
  confirmLabel = 'Log out',
  pendingLabel = 'Logging out…',
  cancelLabel = 'Cancel',
  defaultOpen = false,
  onConfirmSignOut = signOut,
  children = 'Log out',
}: LogoutButtonProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [isPending, startTransition] = useTransition()

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isPending) return
    setOpen(nextOpen)
  }

  function handleConfirm() {
    startTransition(async () => {
      await onConfirmSignOut()
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant={variant}
            size={size}
            className={className}
            title={title}
            aria-label={ariaLabel}
          />
        }
      >
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent className="gap-0 overflow-hidden rounded-[20px] border border-[#173c2d]/16 bg-white p-0 text-[#173c2d] shadow-hero backdrop-blur-none sm:max-w-[420px]">
        <div className="border-b border-[#173c2d]/12 bg-[#f8f9f3] px-6 py-5">
          <div className="mb-3.5 flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-[12px] border border-[#ad2929]/30 bg-[#fdf3f2] text-[#7a1a12]"
            >
              <LogOut className="size-5" />
            </div>
            <span className="font-mono text-[12px] font-medium tracking-[0.04em] text-[#3c4d41] uppercase">
              Account session
            </span>
          </div>
          <AlertDialogHeader className="gap-1.5 text-left">
            <AlertDialogTitle className="font-heading text-[22px] leading-[1.2] font-semibold tracking-[-0.02em] text-[#173c2d]">
              {dialogTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[15px] leading-relaxed text-[#3c4d41]">
              {dialogDescription}
            </AlertDialogDescription>
          </AlertDialogHeader>
        </div>

        <AlertDialogFooter className="gap-2.5 bg-white px-6 py-4">
          <AlertDialogCancel
            disabled={isPending}
            className="min-h-12 rounded-[10px] border-[#173c2d]/22 bg-white px-4 text-[15px] font-semibold text-[#173c2d] shadow-none hover:border-[#215c3f] hover:bg-[#eff4e8] hover:text-[#173c2d]"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="destructive"
            disabled={isPending}
            focusableWhenDisabled
            aria-busy={isPending}
            onClick={handleConfirm}
            className="min-h-12 rounded-[10px] bg-[#9b241c] px-5 text-[15px] font-semibold text-[#f8f9f3] shadow-none hover:bg-[#7a1a12]"
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
