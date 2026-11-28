'use client'

import { useState, useTransition, type ComponentProps, type ReactNode } from 'react'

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
 * Shared Log out trigger with an AlertDialog confirmation step before calling
 * `signOut` so users cannot end their session on an accidental click.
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
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{dialogTitle}</AlertDialogTitle>
          <AlertDialogDescription>{dialogDescription}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="destructive"
            disabled={isPending}
            focusableWhenDisabled
            aria-busy={isPending}
            onClick={handleConfirm}
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
