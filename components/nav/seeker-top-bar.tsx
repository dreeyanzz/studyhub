'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'framer-motion'
import { History, LayoutDashboard, Search } from 'lucide-react'

import { SeekerProfileDialog } from '@/app/(dashboard)/seeker/_components/seeker-profile-dialog'
import { WorqMark } from '@/components/brand/worq-mark'
import { NavLinkPendingIcon } from '@/components/nav/nav-link-pending-icon'
import {
  NotificationBell,
  type PortalNotificationItem,
} from '@/components/notifications/notification-bell'
import { cn } from '@/lib/utils'

import './seeker-top-bar.css'

export interface SeekerTopBarProfile {
  full_name: string | null
  phone_number: string | null
  avatar_url?: string | null
}

interface SeekerTopBarProps {
  profile: SeekerTopBarProfile
  email: string | null
  notifications: PortalNotificationItem[]
  /** Target anchor for the Skip to content link. */
  skipHref?: string
}

const RESERVATIONS_PATH = '/seeker/reservations'

function isDashboardActive(pathname: string): 'page' | 'true' | undefined {
  if (pathname === '/seeker') return 'page'
  if (pathname === RESERVATIONS_PATH || pathname.startsWith(`${RESERVATIONS_PATH}/`)) {
    return undefined
  }
  if (pathname.startsWith('/seeker/')) return 'true'
  return undefined
}

function isSpacesActive(pathname: string): 'page' | 'true' | undefined {
  if (pathname === '/spaces') return 'page'
  if (pathname.startsWith('/spaces/')) return 'true'
  return undefined
}

function isReservationsActive(pathname: string): 'page' | 'true' | undefined {
  if (pathname === RESERVATIONS_PATH) return 'page'
  if (pathname.startsWith(`${RESERVATIONS_PATH}/`)) return 'true'
  return undefined
}

const INDICATOR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
}

const DRAWER_TRANSITION = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.9,
}

const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/seeker',
    icon: LayoutDashboard,
    getCurrent: isDashboardActive,
  },
  {
    id: 'spaces',
    label: 'Spaces',
    href: '/spaces',
    icon: Search,
    getCurrent: isSpacesActive,
  },
  {
    id: 'reservations',
    label: 'Reservations',
    href: RESERVATIONS_PATH,
    icon: History,
    getCurrent: isReservationsActive,
  },
] as const

/**
 * Unified Seeker top bar (STORY-04, STORY-17, D-031, D-100).
 *
 * Renders one persistent, kit-independent fixed 72px Worq bar (#f8f9f3 ground,
 * #173c2d deep pine ink, 1px hairline border, 1280px max width, 48px touch targets)
 * across the entire Seeker journey: /seeker, /spaces, /spaces/[spaceId],
 * /seeker/reservations, /seeker/reservations/[id], /for-hosts, and /privacy.
 */
export function SeekerTopBar({
  profile,
  email,
  notifications,
  skipHref = '#main-content',
}: SeekerTopBarProps) {
  const pathname = usePathname() || '/seeker'
  const shouldReduceMotion = useReducedMotion()
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null)
  const menuOpen = menuOpenPath === pathname
  const toggleRef = useRef<HTMLButtonElement>(null)

  // Close drawer on Escape, resize to desktop, and lock body scroll while open.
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

  return (
    <MotionConfig reducedMotion="user">
      <header className="wq-seeker-top">
        <div className="wq-seeker-top__bar">
          <a href={skipHref} className="wq-seeker-top__skip">
            Skip to content
          </a>

          <Link
            href="/seeker"
            aria-label="Worq Seeker dashboard"
            className="wq-seeker-top__logo"
          >
            <WorqMark className="wq-seeker-top__mark" />
            <span>Worq</span>
          </Link>

          <LayoutGroup id="seeker-top-nav">
            <nav aria-label="Seeker portal" className="wq-seeker-top__links">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const current = item.getCurrent(pathname)
                const active = Boolean(current)
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={current}
                    className={cn('wq-seeker-top__link', active && 'is-active')}
                  >
                    <NavLinkPendingIcon
                      icon={Icon}
                      className="wq-seeker-top__link-icon"
                    />
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId="seeker-nav-highlight"
                        aria-hidden="true"
                        transition={
                          shouldReduceMotion ? { duration: 0 } : INDICATOR_SPRING
                        }
                        className="wq-seeker-top__underline"
                      />
                    )}
                  </Link>
                )
              })}
            </nav>
          </LayoutGroup>

          <div className="wq-seeker-top__actions">
            <NotificationBell
              items={notifications}
              portalKey="seeker"
              align="right"
              tone="light"
            />
            <SeekerProfileDialog
              profile={profile}
              email={email}
              triggerLabel="Profile"
              variant="header"
            />
            <button
              ref={toggleRef}
              type="button"
              className="wq-seeker-top__toggle"
              aria-expanded={menuOpen}
              aria-controls="wq-seeker-drawer"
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
              key="seeker-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              onClick={() => setMenuOpenPath(null)}
              aria-hidden="true"
              className="wq-seeker-top__backdrop"
            />
            <motion.nav
              key="seeker-drawer-panel"
              id="wq-seeker-drawer"
              aria-label="Seeker mobile navigation"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={shouldReduceMotion ? { duration: 0 } : DRAWER_TRANSITION}
              className="wq-seeker-top__drawer"
            >
              <ul className="wq-seeker-top__drawer-list">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const current = item.getCurrent(pathname)
                  const active = Boolean(current)
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        aria-current={current}
                        onClick={() => setMenuOpenPath(null)}
                        className={cn(
                          'wq-seeker-top__drawer-link',
                          active && 'is-active',
                        )}
                      >
                        <span className="inline-flex items-center gap-3">
                          <Icon
                            aria-hidden="true"
                            className={cn(
                              'size-5 shrink-0',
                              active ? 'text-[#215c3f]' : 'text-[#536356]',
                            )}
                          />
                          <span>{item.label}</span>
                        </span>
                        {active && (
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full bg-[#215c3f]"
                          />
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
