'use client'

import Link from 'next/link'

import { HostNav } from '@/app/(dashboard)/host/_components/host-nav'
import { HostProfileMenu } from '@/app/(dashboard)/host/_components/host-profile-menu'
import { WorqMark } from '@/components/brand/worq-mark'
import {
  NotificationBell,
  type PortalNotificationItem,
} from '@/components/notifications/notification-bell'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface HostTopBarProps {
  displayName: string
  email: string | null
  roleLabel?: string
  avatarUrl?: string | null
  notifications: PortalNotificationItem[]
  /**
   * 'sticky' inside the /host portal shell;
   * 'fixed' inside kit-styled public routes (/spaces, /spaces/[spaceId], /for-hosts, /privacy).
   */
  position?: 'sticky' | 'fixed'
  /** Optional skip-link target rendered on public routes (HostLayout renders its own). */
  skipHref?: string
}

/**
 * Unified Worq Host top bar (STORY-17):
 * Used by both HostHeader (/host/*) and PublicTopBar when a signed-in Host visits
 * /spaces, /spaces/[spaceId], /for-hosts, or /privacy so navigation stays consistent.
 */
export function HostTopBar({
  displayName,
  email,
  roleLabel = 'Host',
  avatarUrl = null,
  notifications,
  position = 'sticky',
  skipHref,
}: HostTopBarProps) {
  return (
    <>
      {skipHref ? (
        <a
          href={skipHref}
          className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-lg bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Skip to main content
        </a>
      ) : null}
      <header
        className={cn(
          'z-40 border-b border-foreground/11 bg-background/92 backdrop-blur-md',
          position === 'fixed' ? 'fixed inset-x-0 top-0' : 'sticky top-0',
        )}
      >
        <div className="mx-auto flex min-h-14 w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-2 sm:min-h-[72px] sm:px-8 lg:px-12">
          <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href="/host"
              aria-label="Worq — Host portal"
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'h-auto min-h-12 max-w-full shrink gap-2.5 rounded-lg px-2 py-1.5 font-heading text-lg font-medium tracking-[-0.02em] whitespace-normal text-foreground hover:bg-secondary/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              )}
            >
              <WorqMark className="size-7 shrink-0" />
              <span>Worq</span>
            </Link>
            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-foreground/12 sm:block"
            />
            <HostNav />
          </div>

          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
            <NotificationBell
              items={notifications}
              portalKey="host"
              align="right"
              tone="light"
            />
            <HostProfileMenu
              displayName={displayName}
              email={email}
              roleLabel={roleLabel}
              avatarUrl={avatarUrl}
            />
          </div>
        </div>
      </header>
    </>
  )
}
