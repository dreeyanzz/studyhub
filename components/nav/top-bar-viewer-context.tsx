'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

import { PublicTopBar } from './public-top-bar'
import {
  hasSessionCookie,
  readCachedViewer,
  writeCachedViewer,
} from './top-bar-viewer-cache'

/**
 * Persistent top bar shared across /seeker, /seeker/reservations, /seeker/reservations/[id],
 * /spaces, and /spaces/[spaceId].
 *
 * Mounted once as a sibling of `{children}` in app/layout.tsx (never wrapping `{children}`,
 * so viewer state updates never re-render or interfere with streaming route boundaries).
 * Navigating between Dashboard, Spaces, and Reservations keeps the exact same SeekerTopBar
 * instance mounted (smooth underline slide, zero flicker) while still serving Guests, Hosts,
 * and Admins on /spaces and leaving all other route groups untouched.
 */
export function SeekerDiscoveryTopBar() {
  const pathname = usePathname() ?? ''
  const isSeekerRoute = pathname === '/seeker' || pathname.startsWith('/seeker/')
  const isSpacesRoute = pathname === '/spaces' || pathname.startsWith('/spaces/')

  // Clear stale signed-in viewer state across navigations once the Log out Server Action
  // removes the Supabase session cookie.
  useEffect(() => {
    const current = readCachedViewer()
    if (current && current.status !== 'guest' && !hasSessionCookie()) {
      writeCachedViewer(null)
    }
  }, [pathname])

  if (!isSeekerRoute && !isSpacesRoute) {
    return null
  }

  return (
    <PublicTopBar
      skipHref={isSeekerRoute ? '#main-content' : '#top'}
      defaultToSeekerShell={isSeekerRoute}
    />
  )
}
