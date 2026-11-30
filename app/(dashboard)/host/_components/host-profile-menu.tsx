'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Building2, LogOut } from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { Badge } from '@/components/ui/badge'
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
          'relative flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-brass/50 bg-brass/20 transition-all hover:border-brass hover:ring-2 hover:ring-brass/30 focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar focus-visible:outline-none',
          open && 'border-brass ring-2 ring-brass/40',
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
          <span aria-hidden="true" className="font-heading text-sm font-bold text-brass">
            {initial}
          </span>
        )}
        <span
          className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-sidebar bg-emerald-400"
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="region"
          aria-label="Host account menu"
          className="absolute top-full right-0 z-50 mt-2 max-h-[82vh] w-[min(90vw,20rem)] overflow-y-auto rounded-3xl border border-border bg-background shadow-hero"
        >
          <div className="p-2.5">
            <div className="flex flex-col items-center rounded-2xl border border-border/70 bg-surface-subtle/80 px-4 py-5 text-center">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={`${displayName} avatar`}
                  className="size-16 rounded-full border-2 border-primary/25 object-cover shadow-sm"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-primary to-forest-mid font-heading text-xl font-bold text-white shadow-sm"
                >
                  {initial}
                </div>
              )}
              <p className="mt-3 font-heading text-base font-bold wrap-anywhere text-foreground">
                {displayName}
              </p>
              {email && (
                <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
                  {email}
                </p>
              )}
              <Badge
                variant="secondary"
                className="mt-2 rounded-full bg-brass px-2.5 py-0.5 text-[10px] font-bold text-brass-foreground uppercase"
              >
                {roleLabel}
              </Badge>
            </div>

            <div className="mt-2 space-y-0.5">
              <Link
                href="/host"
                onClick={() => setOpen(false)}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Building2 aria-hidden="true" className="size-4 shrink-0 text-primary" />
                <span>Manage Spaces</span>
              </Link>
            </div>

            <div className="my-2 border-t border-border/70" />

            <LogoutButton
              variant="ghost"
              size="default"
              className="h-auto min-h-11 w-full justify-start gap-3 rounded-xl px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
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
