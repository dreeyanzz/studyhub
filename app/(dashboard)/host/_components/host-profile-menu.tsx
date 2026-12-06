'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Building2, LogOut } from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { cn } from '@/lib/utils'

interface HostProfileMenuProps {
  displayName: string
  email: string | null
  roleLabel: string
  avatarUrl?: string | null
}

/**
 * Chrome-style Host Profile dropdown:
 * Triggered from the circular avatar in HostHeader, showing a centered account
 * summary, quick portal link, and Log out below a divider to keep the top bar clean.
 */
export function HostProfileMenu({
  displayName,
  email,
  roleLabel,
  avatarUrl = null,
}: HostProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (document.querySelector('[role="alertdialog"], [role="dialog"]')) {
        return
      }
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (document.querySelector('[role="alertdialog"], [role="dialog"]')) {
        return
      }
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const initial = displayName.charAt(0).toUpperCase()

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={`Open profile menu for ${displayName}`}
        title={displayName}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'relative flex size-12 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-card text-foreground shadow-2xs transition-colors duration-150 hover:border-primary/40 hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none',
          open && 'border-primary/50 bg-secondary/70',
        )}
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={`${displayName} avatar`}
            className="size-full rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-heading text-sm font-medium text-foreground"
          >
            {initial}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Host account menu"
          className="absolute top-full right-0 z-50 mt-2 max-h-[82vh] w-[min(90vw,19rem)] overflow-y-auto rounded-2xl border border-foreground/12 bg-card shadow-[0_12px_32px_-8px_rgba(23,60,45,0.14)]"
        >
          <div className="p-2">
            <div className="flex flex-col items-center rounded-xl border border-foreground/8 bg-surface-subtle px-4 py-4 text-center">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={`${displayName} avatar`}
                  className="size-14 rounded-full border border-foreground/12 object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex size-14 items-center justify-center rounded-full border border-foreground/12 bg-secondary font-heading text-lg font-medium text-foreground"
                >
                  {initial}
                </div>
              )}
              <p className="mt-2.5 font-heading text-base font-medium wrap-anywhere text-foreground">
                {displayName}
              </p>
              {email && (
                <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
                  {email}
                </p>
              )}
              <span className="mt-2 inline-flex items-center rounded-md border border-foreground/10 bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {roleLabel}
              </span>
            </div>

            <div className="mt-2 space-y-0.5">
              <Link
                href="/host"
                onClick={() => setOpen(false)}
                className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <Building2 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                <span>Manage Spaces</span>
              </Link>
            </div>

            <div className="my-1.5 border-t border-foreground/10" />

            <LogoutButton
              variant="ghost"
              size="default"
              className="h-auto min-h-12 w-full justify-start gap-3 rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut aria-hidden="true" className="size-4 shrink-0" />
              <span>Log out</span>
            </LogoutButton>
          </div>
        </div>
      )}
    </div>
  )
}
