'use client'

// The Seeker portal's navigation (STORY-17, TSK-17.5, D-100). Styled on the Worq
// Kit bar pattern (ST-08, ST-11): plain ink words with a 2px emerald underline on
// the active section, zero heavy pill fill, and 48x48 px touch targets (SRS §3.2.2).
//
// "My reservations" links to the reservation history that STORY-16 built at
// /seeker/reservations (#433). The hold pages under /seeker/reservations/[id] belong to
// My reservations, not to Dashboard, so each link is "current" on its own pages only.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MotionConfig, motion } from 'framer-motion'
import { History, LayoutDashboard, Search } from 'lucide-react'

import { cn } from '@/lib/utils'

const NAV_TRANSITION_KEY = 'worq:nav-transition'
const RESERVATIONS_PATH = '/seeker/reservations'

function isReservationsPath(pathname: string): boolean {
  return pathname === RESERVATIONS_PATH || pathname.startsWith(`${RESERVATIONS_PATH}/`)
}

/**
 * How the Dashboard link marks itself: "page" on /seeker itself, "true" on any other
 * page inside it, so a screen reader hears where the Seeker is. The reservation
 * history and the hold pages under it belong to My reservations, so Dashboard stays
 * unmarked there.
 */
export function dashboardCurrent(pathname: string): 'page' | 'true' | undefined {
  if (pathname === '/seeker') return 'page'
  if (isReservationsPath(pathname)) return undefined
  if (pathname.startsWith('/seeker/')) return 'true'
  return undefined
}

/**
 * How the My reservations link marks itself: "page" on the history page, "true" on a
 * hold page under it.
 */
export function reservationsCurrent(pathname: string): 'page' | 'true' | undefined {
  if (pathname === RESERVATIONS_PATH) return 'page'
  if (pathname.startsWith(`${RESERVATIONS_PATH}/`)) return 'true'
  return undefined
}

// min-h-12 min-w-12: a 48 x 48 px target (SRS §3.2.2).
const linkClass =
  'group relative inline-flex h-auto min-h-12 min-w-12 max-w-full items-center gap-2 rounded-[10px] px-3 py-2 text-[15px] font-medium whitespace-normal wrap-anywhere text-[#173c2d] transition-colors duration-150 hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]'

const currentTextClass = 'font-semibold text-[#173c2d]'

const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
}

function markToSpacesTransition() {
  try {
    sessionStorage.setItem(NAV_TRANSITION_KEY, 'seeker-to-spaces')
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

export function SeekerNav() {
  const pathname = usePathname()
  const dashboard = dashboardCurrent(pathname)
  const reservations = reservationsCurrent(pathname)
  const [slideFromRight, setSlideFromRight] = useState(false)

  useEffect(() => {
    let frame = 0
    try {
      if (sessionStorage.getItem(NAV_TRANSITION_KEY) === 'spaces-to-seeker') {
        sessionStorage.removeItem(NAV_TRANSITION_KEY)
        frame = requestAnimationFrame(() => setSlideFromRight(true))
      }
    } catch {
      // Ignore storage failures.
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const barInitial = slideFromRight ? { x: 120, opacity: 0.6 } : false

  return (
    <MotionConfig reducedMotion="user">
      <nav
        aria-label="Seeker portal"
        className="flex max-w-full min-w-0 flex-wrap items-center gap-1"
      >
        <Link
          href="/seeker"
          aria-current={dashboard}
          className={cn(linkClass, dashboard && currentTextClass)}
        >
          <LayoutDashboard
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0',
              dashboard ? 'text-[#215c3f]' : 'text-[#3c4d41] group-hover:text-[#215c3f]',
            )}
          />
          <span>Dashboard</span>
          {dashboard && (
            <motion.span
              layoutId="seeker-nav-highlight"
              aria-hidden="true"
              initial={barInitial}
              animate={{ x: 0, opacity: 1 }}
              transition={PILL_SPRING}
              className="pointer-events-none absolute inset-x-3 bottom-1.5 h-[2px] rounded-full bg-[#215c3f]"
            />
          )}
        </Link>
        <Link
          href={RESERVATIONS_PATH}
          aria-current={reservations}
          className={cn(linkClass, reservations && currentTextClass)}
        >
          <History
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0',
              reservations
                ? 'text-[#215c3f]'
                : 'text-[#3c4d41] group-hover:text-[#215c3f]',
            )}
          />
          <span>My reservations</span>
          {reservations && (
            <motion.span
              layoutId="seeker-nav-highlight"
              aria-hidden="true"
              initial={barInitial}
              animate={{ x: 0, opacity: 1 }}
              transition={PILL_SPRING}
              className="pointer-events-none absolute inset-x-3 bottom-1.5 h-[2px] rounded-full bg-[#215c3f]"
            />
          )}
        </Link>
        <Link href="/spaces" onClick={markToSpacesTransition} className={linkClass}>
          <Search
            aria-hidden="true"
            className="size-4 shrink-0 text-[#3c4d41] group-hover:text-[#215c3f]"
          />
          <span>Find a Space</span>
        </Link>
      </nav>
    </MotionConfig>
  )
}
