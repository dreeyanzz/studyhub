'use client'

import Link from 'next/link'
import { MotionConfig } from 'framer-motion'

import { HostMobileMenu, HostNav } from '@/app/(dashboard)/host/_components/host-nav'
import { HostProfileMenu } from '@/app/(dashboard)/host/_components/host-profile-menu'
import { WorqMark } from '@/components/brand/worq-mark'
import {
  NotificationBell,
  type PortalNotificationItem,
} from '@/components/notifications/notification-bell'

interface HostTopBarProps {
  displayName: string
  email: string | null
  avatarUrl: string | null
  notifications: PortalNotificationItem[]
  /** The Skip to content target of the public page (#top on kit pages). */
  skipHref: string
}

/**
 * The Host's own top bar on public pages (STORY-17, Luke's #496): when a signed-in Host opens
 * /spaces, a Space profile, /for-hosts or /privacy, they keep Dashboard / Your Spaces / Discovery
 * map, the bell and their profile menu, instead of the visitor's bar with a "Host portal" button.
 * It is the same bar as HostHeader in the /host portal, laid out on the public kit's fixed
 * 72 px nav the way SeekerTopBar is, so the page under it does not move. The name and avatar
 * come from PublicTopBar, which reads the role from profiles, never from user_metadata (D-095).
 */
export function HostTopBar({
  displayName,
  email,
  avatarUrl,
  notifications,
  skipHref,
}: HostTopBarProps) {
  return (
    <MotionConfig reducedMotion="user">
      <header className="nav wq-seeker-nav">
        <div className="wrap nav__bar wq-seeker-bar">
          <a href={skipHref} className="skip-link">
            Skip to content
          </a>

          <Link href="/host" aria-label="Worq Host dashboard" className="nav__logo">
            <WorqMark className="wq-logo size-6 shrink-0" />
            <span>Worq</span>
          </Link>

          <HostNav />

          <div className="wq-seeker-actions ml-auto flex shrink-0 items-center gap-[8px]">
            <NotificationBell
              items={notifications}
              portalKey="host"
              align="right"
              tone="light"
            />
            <HostProfileMenu
              displayName={displayName}
              email={email}
              roleLabel="Host"
              avatarUrl={avatarUrl}
            />
            <HostMobileMenu />
          </div>
        </div>
      </header>
    </MotionConfig>
  )
}
