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

export interface SeekerTopBarProfile {
  full_name: string | null
  phone_number: string | null
  avatar_url?: string | null
}

interface SeekerTopBarProps {
  profile: SeekerTopBarProfile
  email: string | null
  notifications: PortalNotificationItem[]
  /**
   * 'sticky' inside the /seeker dashboard shell (no kit stylesheets);
   * 'fixed' inside taste-skill kit routes (/spaces, /spaces/[spaceId], /for-hosts, /privacy).
   */
  position?: 'sticky' | 'fixed'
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
 * Renders the exact same 72px Worq bar (#f8f9f3 ground, #173c2d deep pine ink,
 * 1px hairline border, equal 1280px .wrap edges, 48px touch targets) across the
 * entire Seeker journey: /seeker, /spaces, /spaces/[spaceId], /seeker/reservations,
 * and /seeker/reservations/[id].
 */
export function SeekerTopBar({
  profile,
  email,
  notifications,
  position = 'sticky',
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

  const isFixed = position === 'fixed'

  return (
    <MotionConfig reducedMotion="user">
      <header
        className={cn(
          isFixed
            ? 'nav wq-seeker-nav'
            : 'sticky top-0 z-40 h-[72px] w-full border-b border-[#173c2d]/12 bg-[#f8f9f3] px-[16px] text-[#173c2d] sm:px-12 lg:px-20',
        )}
      >
        <div
          className={cn(
            isFixed
              ? 'wrap nav__bar wq-seeker-bar'
              : 'mx-auto flex h-full w-full max-w-[1280px] items-center justify-between gap-[12px] lg:gap-16',
          )}
        >
          <a
            href={skipHref}
            className={cn(
              isFixed
                ? 'skip-link'
                : 'sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-[8px] bg-[#215c3f] px-5 font-medium text-[#f8f9f3] outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] focus-visible:outline-solid',
            )}
          >
            Skip to content
          </a>

          <Link
            href="/seeker"
            aria-label="Worq Seeker dashboard"
            className={cn(
              isFixed
                ? 'nav__logo'
                : 'inline-flex min-h-12 shrink-0 items-center gap-2 rounded-[8px] font-heading text-[20px] leading-none font-medium tracking-[-0.02em] text-[#173c2d] transition-colors hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] sm:text-[22px]',
            )}
          >
            <WorqMark className="wq-logo size-6 shrink-0" />
            <span>Worq</span>
          </Link>

          <LayoutGroup id={`seeker-nav-${position}`}>
            <nav
              aria-label="Seeker portal"
              className="wq-seeker-links hidden min-w-0 flex-1 items-center gap-1 lg:flex"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const current = item.getCurrent(pathname)
                const active = Boolean(current)
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={current}
                    className={cn(
                      'wq-seeker-link group relative inline-flex min-h-12 min-w-12 items-center gap-2 rounded-[8px] px-3 py-2 text-[15px] font-medium whitespace-nowrap text-[#173c2d] transition-colors duration-150 hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
                      active && 'font-semibold text-[#173c2d]',
                    )}
                  >
                    <NavLinkPendingIcon
                      icon={Icon}
                      className={cn(
                        'size-4 shrink-0 transition-colors',
                        active
                          ? 'text-[#215c3f]'
                          : 'text-[#536356] group-hover:text-[#215c3f]',
                      )}
                    />
                    <span>{item.label}</span>
                    {active &&
                      (isFixed ? (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-3 bottom-1.5 h-[2px] rounded-full bg-[#215c3f]"
                        />
                      ) : (
                        <motion.span
                          layoutId="seeker-nav-highlight"
                          aria-hidden="true"
                          transition={
                            shouldReduceMotion ? { duration: 0 } : INDICATOR_SPRING
                          }
                          className="pointer-events-none absolute inset-x-3 bottom-1.5 h-[2px] rounded-full bg-[#215c3f]"
                        />
                      ))}
                  </Link>
                )
              })}
            </nav>
          </LayoutGroup>

          <div className="wq-seeker-actions ml-auto flex shrink-0 items-center gap-[8px]">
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
              className="wq-nav__toggle inline-grid size-[48px] shrink-0 place-items-center rounded-[8px] border border-[#173c2d]/20 bg-transparent text-[#173c2d] transition-colors hover:bg-[#e5eddc]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] lg:hidden"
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
              className="fixed inset-x-0 top-[72px] bottom-0 z-40 bg-[#173c2d]/25 lg:hidden"
            />
            <motion.nav
              key="seeker-drawer-panel"
              id="wq-seeker-drawer"
              aria-label="Seeker mobile navigation"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={shouldReduceMotion ? { duration: 0 } : DRAWER_TRANSITION}
              className="wq-nav-drawer fixed inset-x-0 top-[72px] z-50 max-h-[calc(100svh-72px)] overflow-y-auto border-b border-[#173c2d]/12 bg-[#f8f9f3] px-6 py-4 text-[#173c2d] shadow-lg sm:px-12 lg:hidden"
            >
              <ul className="divide-y divide-[#173c2d]/10">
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
                          'flex min-h-14 w-full items-center justify-between gap-3 py-2 text-[18px] font-medium text-[#173c2d] transition-colors hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
                          active && 'font-semibold text-[#215c3f]',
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
