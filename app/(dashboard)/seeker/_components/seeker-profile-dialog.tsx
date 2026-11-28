'use client'

import { ArrowLeft, UserRound } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

import { ProfileForm } from './profile-form'

interface SeekerProfileDialogProps {
  profile: {
    full_name: string | null
    phone_number: string | null
  }
  email: string | null
  triggerLabel?: string
  triggerClassName?: string
  variant?: 'header' | 'surface'
}

/**
 * Floating Seeker Profile modal (STORY-04, STORY-17):
 * Keeps /seeker clutter-free right after sign-in while opening full profile
 * editing and validation inside a floating card from the top navigator or dashboard.
 */
export function SeekerProfileDialog({
  profile,
  email,
  triggerLabel = 'Profile',
  triggerClassName,
  variant = 'header',
}: SeekerProfileDialogProps) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="default"
            className={cn(
              'h-auto min-h-12 max-w-full min-w-12 shrink gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-normal',
              variant === 'header'
                ? 'border-brass/40 bg-white/10 text-white hover:border-brass hover:bg-white/18 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar'
                : 'border-border bg-card text-foreground shadow-2xs hover:border-primary/45 hover:bg-surface-subtle',
              triggerClassName,
            )}
          />
        }
      >
        <UserRound
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0',
            variant === 'header' ? 'text-brass' : 'text-primary',
          )}
        />
        <span>{triggerLabel}</span>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-background p-0 shadow-hero sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Seeker profile details</DialogTitle>
        <DialogDescription className="sr-only">
          Review and update the name and phone number shown on your check-in passes.
        </DialogDescription>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-sidebar px-5 py-3 text-sidebar-foreground">
          <div className="flex items-center gap-2">
            <UserRound aria-hidden="true" className="size-4 shrink-0 text-brass" />
            <span className="font-heading text-sm font-bold tracking-[-0.01em] text-white">
              Account Profile
            </span>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-12 max-w-full min-w-12 shrink gap-1.5 rounded-xl border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold whitespace-normal text-white hover:border-brass hover:bg-white/18 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar"
              />
            }
          >
            <ArrowLeft aria-hidden="true" className="size-3.5 shrink-0 text-brass" />
            <span>Back to Dashboard</span>
          </DialogClose>
        </div>

        <div className="p-4 sm:p-5">
          <ProfileForm profile={profile} email={email} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
