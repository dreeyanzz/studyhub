'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'

import { WorqMark } from '@/components/brand/worq-mark'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getHostNotifications, getSeekerNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

import { HostTopBar } from './host-top-bar'
import { SeekerTopBar } from './seeker-top-bar'
import {
  readCachedViewer,
  writeCachedViewer,
  type ResolvedViewer,
} from './top-bar-viewer-cache'
import { useTopBarViewer } from './top-bar-viewer-context'

// The viewer cache (top-bar-viewer-cache.ts) avoids flashing the guest header when a
// signed-in Seeker, Host, or Administrator moves between /spaces, /spaces/[spaceId],
// /for-hosts and /privacy, or arrives from their portal (PrimeTopBarViewer).

function NavActionLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus()
  if (!pending) return label
  return (
    <span className="relative inline-flex items-center justify-center">
      <span className="opacity-0">{label}</span>
      <span
        aria-hidden="true"
        className="absolute inset-0 inline-flex items-center justify-center"
      >
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      </span>
      <span className="sr-only">Loading…</span>
    </span>
  )
}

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

  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string' &&
    user.user_metadata.avatar_url.length > 0
      ? user.user_metadata.avatar_url
      : null

  if (profile.role === 'seeker') {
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

  // A Host keeps their own top bar on public pages (STORY-17, Luke's #496).
  if (profile.role === 'host') {
    const notifications = await getHostNotifications(supabase, user.id)
    return {
      status: 'host',
      displayName: profile.full_name || 'Host account',
      email: user.email ?? null,
      avatarUrl,
      notifications,
    }
  }

  return { status: 'portal', role: 'admin' }
}

interface PublicTopBarProps {
  /** Target anchor for the Skip to content link (#top on kit pages, #main-content on auth). */
  skipHref?: string
  /** Set false to skip client session resolution (e.g. static landing tests). */
  resolveViewer?: boolean
  /**
   * Keep the SeekerTopBar shell visible before client auth/priming settles (used on
   * /seeker* routes so hard refreshes never flash the guest bar).
   */
  defaultToSeekerShell?: boolean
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
  defaultToSeekerShell = false,
}: PublicTopBarProps) {
  const pathname = usePathname() ?? ''
  const shouldReduceMotion = useReducedMotion()
  const viewerCtx = useTopBarViewer()
  const setCtxViewer = viewerCtx?.setViewer
  const [localViewer, setLocalViewer] = useState<ResolvedViewer>(
    () => (resolveViewer && readCachedViewer()) || { status: 'guest' },
  )
  const viewer: ResolvedViewer = resolveViewer
    ? (viewerCtx?.viewer ?? localViewer)
    : { status: 'guest' }
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const menuOpen = menuOpenPath === pathname
  const toggleRef = useRef<HTMLButtonElement>(null)
  const defaultToSeekerShellRef = useRef(defaultToSeekerShell)

  useEffect(() => {
    defaultToSeekerShellRef.current = defaultToSeekerShell
  }, [defaultToSeekerShell])

  const isHome = pathname === '/' || pathname === ''
  const isSpaces = pathname === '/spaces' || pathname.startsWith('/spaces/')
  const isForHosts = pathname === '/for-hosts'
  const isLogin = pathname === '/login'

  useEffect(() => {
    if (!resolveViewer) return
    let active = true
    let unsubscribe: (() => void) | undefined

    const commitViewer = (next: ResolvedViewer) => {
      if (setCtxViewer) {
        setCtxViewer(next)
      } else {
        writeCachedViewer(next)
        if (active) setLocalViewer(next)
      }
    }

    async function syncViewer(supabase: ReturnType<typeof createClient>) {
      try {
        const next = await resolveClientViewer(supabase)
        if (!active) return
        if (defaultToSeekerShellRef.current && next.status === 'guest') return
        commitViewer(next)
      } catch {
        if (!active || defaultToSeekerShellRef.current) return
        commitViewer({ status: 'guest' })
      }
    }

    async function init() {
      try {
        const supabase = createClient()
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!session) {
            if (!defaultToSeekerShellRef.current) {
              commitViewer({ status: 'guest' })
            }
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
        if (!active || defaultToSeekerShellRef.current) return
        commitViewer({ status: 'guest' })
      }
    }

    void init()
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [resolveViewer, setCtxViewer])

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

  // Signed-in Seekers always keep the unified Seeker top bar across /seeker*,
  // /spaces, /spaces/[spaceId], /for-hosts, and /privacy.
  if (viewer.status === 'seeker') {
    return (
      <SeekerTopBar
        skipHref={skipHref}
        profile={viewer.profile}
        email={viewer.email}
        notifications={viewer.notifications}
      />
    )
  }

  if (defaultToSeekerShell) {
    return (
      <SeekerTopBar
        skipHref={skipHref}
        profile={{ full_name: null, phone_number: null, avatar_url: null }}
        email={null}
        notifications={[]}
      />
    )
  }

  if (viewer.status === 'host') {
    return (
      <HostTopBar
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
          label: 'Back to your portal',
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
                For Hosts
              </Link>
            </div>
          </nav>

          <div className="nav__actions">
            {secondaryAction && (
              <Link className="nav__link" href={secondaryAction.href}>
                <NavActionLabel label={secondaryAction.label} />
              </Link>
            )}
            <Link className="btn btn--primary" href={primaryAction.href}>
              <NavActionLabel label={primaryAction.label} />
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
                      <span>For Hosts</span>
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
                    <NavActionLabel label={primaryAction.label} />
                  </Link>
                  {secondaryAction && (
                    <Link
                      className="wq-nav-drawer__secondary"
                      href={secondaryAction.href}
                      onClick={() => setMenuOpenPath(null)}
                    >
                      <NavActionLabel label={secondaryAction.label} />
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
