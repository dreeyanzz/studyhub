'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'

import { WorqMark } from '@/components/brand/worq-mark'
import type { PortalNotificationItem } from '@/components/notifications/notification-bell'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getHostNotifications, getSeekerNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

import { HostTopBar } from './host-top-bar'
import { SeekerTopBar, type SeekerTopBarProfile } from './seeker-top-bar'

type ResolvedViewer =
  | { status: 'guest' }
  | { status: 'unconfirmed' }
  | {
      status: 'seeker'
      profile: SeekerTopBarProfile
      email: string | null
      notifications: PortalNotificationItem[]
    }
  | {
      status: 'host'
      displayName: string
      email: string | null
      avatarUrl: string | null
      notifications: PortalNotificationItem[]
    }
  | { status: 'portal'; role: 'admin' }

// Module-level cache avoids flashing the guest header when a signed-in Seeker,
// Host, or Administrator moves between /spaces, /spaces/[spaceId], /for-hosts,
// and /privacy. Cleared immediately on sign-out.
let cachedViewer: ResolvedViewer | null = null

const chevron = (
  <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
    <path
      d="M3 4.5l3 3 3-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const DRAWER_TRANSITION = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.9,
}

async function resolveClientViewer(
  supabase: ReturnType<typeof createClient>,
): Promise<ResolvedViewer> {
  // Fast local cookie check so signed-out visitors resolve immediately without
  // waiting on a network round-trip.
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) return { status: 'guest' }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { status: 'guest' }

  // Role and role_confirmed always come from profiles, never user_metadata (D-095).
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone_number, role, role_confirmed')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) return { status: 'guest' }
  if (!profile.role_confirmed) return { status: 'unconfirmed' }

  if (profile.role === 'seeker') {
    const avatarUrl =
      typeof user.user_metadata?.avatar_url === 'string' &&
      user.user_metadata.avatar_url.length > 0
        ? user.user_metadata.avatar_url
        : null
    const notifications = await getSeekerNotifications(supabase)
    return {
      status: 'seeker',
      profile: {
        full_name: profile.full_name,
        phone_number: profile.phone_number,
        avatar_url: avatarUrl,
      },
      email: user.email ?? null,
      notifications,
    }
  }

  if (profile.role === 'host') {
    const avatarUrl =
      typeof user.user_metadata?.avatar_url === 'string' &&
      user.user_metadata.avatar_url.length > 0
        ? user.user_metadata.avatar_url
        : null
    const notifications = await getHostNotifications(supabase, user.id)
    return {
      status: 'host',
      displayName: profile.full_name || 'Host portal',
      email: user.email ?? null,
      avatarUrl,
      notifications,
    }
  }

  return {
    status: 'portal',
    role: 'admin',
  }
}

interface PublicTopBarProps {
  /** Target anchor for the Skip to content link (#top on kit pages, #main-content on auth). */
  skipHref?: string
  /** Set false to skip client session resolution (e.g. static landing tests). */
  resolveViewer?: boolean
}

/**
 * Unified Worq public top bar (STORY-17, D-031, D-100).
 *
 * Shared across /, /spaces, /spaces/[spaceId], /for-hosts, /privacy, /login,
 * /register, and /choose-role:
 * - Signed-out visitors see one consistent 72px bar everywhere (Worq logo,
 *   Spaces / How it works / For hosts, Log in + Find a seat, adapting cleanly on
 *   /login and /register without changing height or structure).
 * - Signed-in Seekers seamlessly get the exact SeekerTopBar (Worq -> /seeker,
 *   Dashboard / Spaces / Reservations, NotificationBell, Profile menu) on
 *   /spaces and /spaces/[spaceId] while keeping /spaces ISR cookie-free.
 * - Signed-in Hosts and Administrators keep the same 72px bar geometry with a
 *   direct link back to /host or /admin.
 */
export function PublicTopBar({
  skipHref = '#top',
  resolveViewer = true,
}: PublicTopBarProps) {
  const pathname = usePathname() ?? ''
  const shouldReduceMotion = useReducedMotion()
  const [viewer, setViewer] = useState<ResolvedViewer>(() =>
    resolveViewer && cachedViewer ? cachedViewer : { status: 'guest' },
  )
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const menuOpen = menuOpenPath === pathname
  const toggleRef = useRef<HTMLButtonElement>(null)

  const isHome = pathname === '/' || pathname === ''
  const isSpaces = pathname === '/spaces' || pathname.startsWith('/spaces/')
  const isForHosts = pathname === '/for-hosts'
  const isLogin = pathname === '/login'

  useEffect(() => {
    if (!resolveViewer) return
    let active = true
    let unsubscribe: (() => void) | undefined

    async function syncViewer(supabase: ReturnType<typeof createClient>) {
      try {
        const next = await resolveClientViewer(supabase)
        cachedViewer = next
        if (active) setViewer(next)
      } catch {
        cachedViewer = { status: 'guest' }
        if (active) setViewer({ status: 'guest' })
      }
    }

    async function init() {
      try {
        const supabase = createClient()
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!session) {
            cachedViewer = { status: 'guest' }
            if (active) setViewer({ status: 'guest' })
            return
          }
          void syncViewer(supabase)
        })
        if (!active) {
          subscription.unsubscribe()
          return
        }
        unsubscribe = () => subscription.unsubscribe()
        await syncViewer(supabase)
      } catch {
        cachedViewer = { status: 'guest' }
        if (active) setViewer({ status: 'guest' })
      }
    }

    void init()
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [resolveViewer])

  useEffect(() => {
    if (!menuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpenPath(null)
        toggleRef.current?.focus()
      }
    }

    const mq = window.matchMedia('(min-width: 1024px)')
    const handleMedia = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpenPath(null)
    }

    document.addEventListener('keydown', handleKeyDown)
    mq.addEventListener('change', handleMedia)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
      mq.removeEventListener('change', handleMedia)
    }
  }, [menuOpen])

  // Signed-in Seekers and Hosts keep their portal top bar across /spaces,
  // /spaces/[spaceId], /for-hosts, and /privacy.
  if (viewer.status === 'seeker') {
    return (
      <SeekerTopBar
        position="fixed"
        skipHref={skipHref}
        profile={viewer.profile}
        email={viewer.email}
        notifications={viewer.notifications}
      />
    )
  }

  if (viewer.status === 'host') {
    return (
      <HostTopBar
        position="fixed"
        skipHref={skipHref}
        displayName={viewer.displayName}
        email={viewer.email}
        avatarUrl={viewer.avatarUrl}
        notifications={viewer.notifications}
      />
    )
  }

  const howItWorksHref = isHome ? '#how-it-works' : '/#how-it-works'
  const logoHref = isHome ? '#top' : '/'

  const secondaryAction =
    viewer.status === 'portal'
      ? null
      : viewer.status === 'unconfirmed'
        ? { label: 'Find a seat', href: '/spaces' }
        : isLogin
          ? { label: 'Sign up', href: '/register' }
          : { label: 'Log in', href: '/login' }

  const primaryAction =
    viewer.status === 'portal'
      ? {
          label: 'Admin portal',
          href: dashboardFor(viewer.role),
        }
      : viewer.status === 'unconfirmed'
        ? { label: 'Finish sign-up', href: '/choose-role' }
        : { label: 'Find a seat', href: '/spaces' }

  return (
    <MotionConfig reducedMotion="user">
      <header className="nav">
        <div className="wrap nav__bar">
          <a className="skip-link" href={skipHref}>
            Skip to content
          </a>
          <Link className="nav__logo" href={logoHref}>
            <WorqMark className="wq-logo" />
            Worq
          </Link>

          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <Link
                className="nav__link"
                href="/spaces"
                aria-current={isSpaces ? 'page' : undefined}
              >
                Spaces {chevron}
              </Link>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-3">
                    <p className="t-label">By the room</p>
                    <Link href="/spaces?tags=noise_silent">
                      Silent study<span>No talking or calls</span>
                    </Link>
                    <Link href="/spaces?tags=wifi_fast">
                      Fast Wi-Fi<span>50+ Mbps for video calls</span>
                    </Link>
                    <Link href="/spaces?tags=outlets_all">
                      Outlets at every seat<span>Power at each desk</span>
                    </Link>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">By the clock</p>
                    <Link href="/spaces?hours=open_now">
                      Open now<span>Spaces you can walk into</span>
                    </Link>
                    <Link href="/spaces?hours=open_late">
                      Open late<span>For the evening shift</span>
                    </Link>
                    <Link href="/spaces?hours=open_24h">
                      Open 24 hours<span>Any hour of the night</span>
                    </Link>
                  </div>
                  <Link className="menu-card span-3 start-10" href="/spaces">
                    <div className="panel">
                      <Image
                        className="frame__img"
                        src="/images/public-landing/library.webp"
                        alt="A reading room with long tables and lamps"
                        width={640}
                        height={360}
                        sizes="300px"
                      />
                    </div>
                    <span className="t-card">See Spaces on the map</span>
                    <span className="t-small muted">Every Verified Space near you</span>
                  </Link>
                </div>
              </div>
            </div>

            <div className="nav__item">
              {isHome ? (
                <a className="nav__link" href={howItWorksHref}>
                  How it works
                </a>
              ) : (
                <Link className="nav__link" href={howItWorksHref}>
                  How it works
                </Link>
              )}
            </div>

            <div className="nav__item">
              <Link
                className="nav__link"
                href="/for-hosts"
                aria-current={isForHosts ? 'page' : undefined}
              >
                For hosts
              </Link>
            </div>
          </nav>

          <div className="nav__actions">
            {secondaryAction && (
              <Link className="nav__link" href={secondaryAction.href}>
                {secondaryAction.label}
              </Link>
            )}
            <Link className="btn btn--primary" href={primaryAction.href}>
              {primaryAction.label}
            </Link>
            <button
              ref={toggleRef}
              className="wq-nav__toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="wq-public-drawer"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() =>
                setMenuOpenPath((prev) => (prev === pathname ? null : pathname))
              }
            >
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                {menuOpen ? (
                  <path
                    d="M4 4l10 10M14 4L4 14"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M2 5h14M2 13h14"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="public-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              onClick={() => setMenuOpenPath(null)}
              aria-hidden="true"
              className="wq-nav-backdrop"
            />
            <motion.nav
              key="public-drawer-panel"
              id="wq-public-drawer"
              aria-label="Mobile navigation"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={shouldReduceMotion ? { duration: 0 } : DRAWER_TRANSITION}
              className="wq-nav-drawer"
            >
              <div className="wrap wq-nav-drawer__inner">
                <ul className="wq-nav-drawer__list">
                  <li>
                    <Link
                      href="/spaces"
                      aria-current={isSpaces ? 'page' : undefined}
                      onClick={() => setMenuOpenPath(null)}
                      className={cn('wq-nav-drawer__link', isSpaces && 'is-active')}
                    >
                      <span>Spaces</span>
                      {isSpaces && (
                        <span aria-hidden="true" className="wq-nav-drawer__dot" />
                      )}
                    </Link>
                  </li>
                  <li>
                    {isHome ? (
                      <a
                        href={howItWorksHref}
                        onClick={() => setMenuOpenPath(null)}
                        className="wq-nav-drawer__link"
                      >
                        <span>How it works</span>
                      </a>
                    ) : (
                      <Link
                        href={howItWorksHref}
                        onClick={() => setMenuOpenPath(null)}
                        className="wq-nav-drawer__link"
                      >
                        <span>How it works</span>
                      </Link>
                    )}
                  </li>
                  <li>
                    <Link
                      href="/for-hosts"
                      aria-current={isForHosts ? 'page' : undefined}
                      onClick={() => setMenuOpenPath(null)}
                      className={cn('wq-nav-drawer__link', isForHosts && 'is-active')}
                    >
                      <span>For hosts</span>
                      {isForHosts && (
                        <span aria-hidden="true" className="wq-nav-drawer__dot" />
                      )}
                    </Link>
                  </li>
                </ul>

                <div className="wq-nav-drawer__actions">
                  <Link
                    className="btn btn--primary wq-nav-drawer__primary"
                    href={primaryAction.href}
                    onClick={() => setMenuOpenPath(null)}
                  >
                    {primaryAction.label}
                  </Link>
                  {secondaryAction && (
                    <Link
                      className="wq-nav-drawer__secondary"
                      href={secondaryAction.href}
                      onClick={() => setMenuOpenPath(null)}
                    >
                      {secondaryAction.label}
                    </Link>
                  )}
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
