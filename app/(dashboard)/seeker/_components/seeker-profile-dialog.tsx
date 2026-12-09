'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  History,
  LogOut,
  Pencil,
  Phone,
  Search,
  UserRound,
  X,
} from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { ProfileForm } from './profile-form'

interface SeekerProfileDialogProps {
  profile: {
    full_name: string | null
    phone_number: string | null
    avatar_url?: string | null
  }
  email: string | null
  triggerLabel?: string
  triggerClassName?: string
  variant?: 'header' | 'surface'
}

/**
 * Chrome-style Seeker Profile dropdown (STORY-04, STORY-17):
 * Triggered from the circular avatar in the header, showing a centered account
 * header, clean menu rows (Edit Profile, My Reservations, Find a Space), and Log out.
 */
export function SeekerProfileDialog({
  profile,
  email,
  triggerLabel = 'Profile',
  triggerClassName,
  variant = 'header',
}: SeekerProfileDialogProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (document.querySelector('[role="alertdialog"], [role="dialog"]')) {
        return
      }
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
        setEditing(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (document.querySelector('[role="alertdialog"], [role="dialog"]')) {
        return
      }
      if (event.key === 'Escape') {
        setOpen(false)
        setEditing(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const displayName = profile.full_name || email || 'Seeker Account'
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <div ref={containerRef} className="relative shrink-0">
      {variant === 'header' ? (
        <button
          type="button"
          aria-label={`Open ${triggerLabel.toLowerCase()} menu for ${displayName}`}
          title={displayName}
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => {
            setOpen((prev) => {
              if (prev) setEditing(false)
              return !prev
            })
          }}
          className={cn(
            'relative flex size-[48px] shrink-0 items-center justify-center rounded-full border border-[#173c2d]/22 bg-[#e5eddc] text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#ddebcc] focus-visible:ring-2 focus-visible:ring-[#215c3f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f9f3] focus-visible:outline-none',
            open && 'border-[#215c3f] bg-[#ddebcc]',
            triggerClassName,
          )}
        >
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={`${displayName} avatar`}
              className="size-full rounded-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="font-heading text-sm font-semibold text-[#173c2d]"
            >
              {initial}
            </span>
          )}
        </button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="default"
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => {
            setOpen((prev) => {
              if (prev) setEditing(false)
              return !prev
            })
          }}
          className={cn(
            'h-auto min-h-12 max-w-full min-w-12 shrink gap-2 rounded-xl border-border bg-card px-4 py-2 text-sm font-semibold whitespace-normal text-foreground shadow-2xs hover:border-primary/45 hover:bg-surface-subtle',
            triggerClassName,
          )}
        >
          <UserRound aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>{triggerLabel}</span>
        </Button>
      )}

      {open && (
        <div
          role="region"
          aria-label="Account profile menu"
          className={cn(
            'absolute top-full right-0 z-50 mt-2 max-h-[82vh] overflow-y-auto rounded-[20px] border border-[#173c2d]/16 bg-white shadow-hero',
            editing ? 'w-[min(92vw,30rem)]' : 'w-[min(90vw,20rem)]',
          )}
        >
          {editing ? (
            <>
              <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[#173c2d]/12 bg-[#f8f9f3] px-4 py-3 text-[#173c2d]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    aria-label="Back to account menu"
                    className="inline-flex size-10 items-center justify-center rounded-[10px] text-[#173c2d] transition-colors hover:bg-[#e5eddc] focus-visible:ring-2 focus-visible:ring-[#215c3f] focus-visible:outline-none"
                  >
                    <ArrowLeft aria-hidden="true" className="size-4 text-[#215c3f]" />
                  </button>
                  <span className="font-heading text-sm font-semibold tracking-[-0.01em] text-[#173c2d]">
                    Edit Profile
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close profile menu"
                  onClick={() => {
                    setOpen(false)
                    setEditing(false)
                  }}
                  className="size-10 rounded-[10px] text-[#173c2d] hover:bg-[#e5eddc] hover:text-[#173c2d] focus-visible:ring-2 focus-visible:ring-[#215c3f]"
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </div>
              <div className="p-4 sm:p-5">
                <ProfileForm profile={profile} email={email} />
              </div>
            </>
          ) : (
            <div className="p-2.5">
              {/* Unified Worq vertical profile header card ([O2]) */}
              <div className="flex flex-col items-center rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] px-4 py-5 text-center">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_url}
                    alt={`${displayName} avatar`}
                    className="size-16 rounded-full border border-[#173c2d]/20 object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex size-16 items-center justify-center rounded-full bg-[#215c3f] font-heading text-xl font-semibold text-[#f8f9f3]"
                  >
                    {initial}
                  </div>
                )}
                <p className="mt-3 font-heading text-base font-semibold wrap-anywhere text-[#173c2d]">
                  {displayName}
                </p>
                {email && (
                  <p className="mt-0.5 text-[13px] wrap-anywhere text-[#3c4d41]">
                    {email}
                  </p>
                )}
                {profile.phone_number && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#3c4d41]">
                    <Phone aria-hidden="true" className="size-3 text-[#215c3f]" />
                    <span>{profile.phone_number}</span>
                  </p>
                )}
                <span className="mt-2.5 inline-flex items-center rounded-[8px] border border-[#215c3f]/22 bg-[#e5eddc] px-2.5 py-0.5 font-mono text-[13px] font-medium text-[#173c2d]">
                  Seeker
                </span>
              </div>

              {/* Unified vertical stacked menu rows ([O2]) */}
              <div className="mt-2 flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[14px] font-medium text-[#173c2d] transition-colors hover:bg-[#eff4e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                >
                  <Pencil aria-hidden="true" className="size-4 shrink-0 text-[#215c3f]" />
                  <span>Edit Profile</span>
                </button>

                <Link
                  href="/seeker/reservations"
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#173c2d] transition-colors hover:bg-[#eff4e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                >
                  <History
                    aria-hidden="true"
                    className="size-4 shrink-0 text-[#215c3f]"
                  />
                  <span>My reservations</span>
                </Link>

                <Link
                  href="/spaces"
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#173c2d] transition-colors hover:bg-[#eff4e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                >
                  <Search aria-hidden="true" className="size-4 shrink-0 text-[#215c3f]" />
                  <span>Find a Space</span>
                </Link>
              </div>

              <div className="my-2 border-t border-[#173c2d]/12" />

              <LogoutButton
                variant="ghost"
                size="default"
                className="h-auto min-h-12 w-full justify-start gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium text-[#7a1a12] hover:bg-[#fdf3f2] hover:text-[#7a1a12]"
              >
                <LogOut aria-hidden="true" className="size-4 shrink-0" />
                <span>Log out</span>
              </LogoutButton>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
