'use client'

// The Seeker portal's navigation (STORY-17, TSK-17.5). Before it, the portal header
// had only Log out, and the dashboard hid its Find a Space card while the Seeker held
// a unit, so the portal had no way out but the browser's back button.
//
// "My reservations" links to the reservation history that STORY-16 built at
// /seeker/reservations (#433). The hold pages under /seeker/reservations/[id] belong to
// My reservations, not to Dashboard, so each link is "current" on its own pages only.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MotionConfig, motion } from 'framer-motion'
import { History, LayoutDashboard, Search } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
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
const linkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  'relative isolate h-auto min-h-12 min-w-12 max-w-full rounded-xl px-4 py-2 whitespace-normal wrap-anywhere text-white/85 transition-colors duration-200 hover:bg-sidebar-accent hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar active:scale-[0.98]',
)
const currentTextClass =
  'text-brass-foreground hover:bg-transparent hover:text-brass-foreground'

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

  const pillInitial = slideFromRight ? { x: 140, opacity: 0.75 } : false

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
          {dashboard && (
            <motion.span
              layoutId="seeker-nav-highlight"
              aria-hidden="true"
              initial={pillInitial}
              animate={{ x: 0, opacity: 1 }}
              transition={PILL_SPRING}
              className="absolute inset-0 -z-10 rounded-xl bg-brass shadow-sm"
            />
          )}
          <LayoutDashboard aria-hidden="true" className="size-4 shrink-0" />
          Dashboard
        </Link>
        <Link
          href={RESERVATIONS_PATH}
          aria-current={reservations}
          className={cn(linkClass, reservations && currentTextClass)}
        >
          {reservations && (
            <motion.span
              layoutId="seeker-nav-highlight"
              aria-hidden="true"
              initial={pillInitial}
              animate={{ x: 0, opacity: 1 }}
              transition={PILL_SPRING}
              className="absolute inset-0 -z-10 rounded-xl bg-brass shadow-sm"
            />
          )}
          <History aria-hidden="true" className="size-4 shrink-0" />
          My reservations
        </Link>
        <Link href="/spaces" onClick={markToSpacesTransition} className={linkClass}>
          <Search aria-hidden="true" className="size-4 shrink-0" />
          Find a Space
        </Link>
      </nav>
    </MotionConfig>
  )
}
