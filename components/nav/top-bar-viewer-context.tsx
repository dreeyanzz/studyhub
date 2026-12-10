'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { usePathname } from 'next/navigation'

import { PublicTopBar } from './public-top-bar'
import {
  hasSessionCookie,
  writeCachedViewer,
  type ResolvedViewer,
} from './top-bar-viewer-cache'

interface TopBarViewerContextValue {
  viewer: ResolvedViewer | null
  setViewer: (next: ResolvedViewer) => void
  primeViewer: (next: ResolvedViewer) => void
}

const TopBarViewerContext = createContext<TopBarViewerContextValue | null>(null)

function isSameViewer(a: ResolvedViewer | null, b: ResolvedViewer): boolean {
  if (!a || a.status !== b.status) return false
  if (a.status === 'guest' || a.status === 'unconfirmed') return true
  if (a.status === 'portal' && b.status === 'portal') return a.role === b.role
  if (a.status === 'seeker' && b.status === 'seeker') {
    return (
      a.email === b.email &&
      a.profile.full_name === b.profile.full_name &&
      a.profile.phone_number === b.profile.phone_number &&
      a.profile.avatar_url === b.profile.avatar_url &&
      a.notifications.length === b.notifications.length &&
      a.notifications.every(
        (item, index) =>
          item.id === b.notifications[index]?.id &&
          item.title === b.notifications[index]?.title &&
          item.description === b.notifications[index]?.description,
      )
    )
  }
  if (a.status === 'host' && b.status === 'host') {
    return (
      a.displayName === b.displayName &&
      a.email === b.email &&
      a.avatarUrl === b.avatarUrl &&
      a.notifications.length === b.notifications.length &&
      a.notifications.every(
        (item, index) =>
          item.id === b.notifications[index]?.id &&
          item.title === b.notifications[index]?.title &&
          item.description === b.notifications[index]?.description,
      )
    )
  }
  return false
}

/**
 * Root-level context holding the resolved viewer identity so the unified top bar
 * persists seamlessly across /seeker*, /spaces, and /spaces/[spaceId] while keeping
 * /spaces ISR cookie-free (D-055, STORY-17).
 */
export function TopBarViewerProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [viewer, setViewerState] = useState<ResolvedViewer | null>(null)

  const setViewer = useCallback((next: ResolvedViewer) => {
    writeCachedViewer(next)
    setViewerState((prev) => (isSameViewer(prev, next) ? prev : next))
  }, [])

  const primeViewer = useCallback((next: ResolvedViewer) => {
    writeCachedViewer(next)
    setViewerState((prev) => (isSameViewer(prev, next) ? prev : next))
  }, [])

  // Clear stale signed-in viewer state across navigations once the Log out Server Action
  // removes the Supabase session cookie (mirroring top-bar-viewer-cache.ts).
  useEffect(() => {
    if (!viewer || viewer.status === 'guest') return
    if (!hasSessionCookie()) {
      writeCachedViewer(null)
      const frame = window.requestAnimationFrame(() => setViewerState(null))
      return () => window.cancelAnimationFrame(frame)
    }
  }, [pathname, viewer])

  const value = useMemo(
    () => ({ viewer, setViewer, primeViewer }),
    [viewer, setViewer, primeViewer],
  )

  return (
    <TopBarViewerContext.Provider value={value}>{children}</TopBarViewerContext.Provider>
  )
}

export function useTopBarViewer(): TopBarViewerContextValue | null {
  return useContext(TopBarViewerContext)
}

/**
 * Persistent top bar shared across /seeker, /seeker/reservations, /seeker/reservations/[id],
 * /spaces, and /spaces/[spaceId].
 *
 * Mounted once in app/layout.tsx so navigating between Dashboard, Spaces, and Reservations
 * keeps the exact same SeekerTopBar instance mounted (smooth underline slide, zero flicker)
 * while still serving Guests, Hosts, and Admins on /spaces and leaving all other route groups
 * untouched.
 */
export function SeekerDiscoveryTopBar() {
  const pathname = usePathname() ?? ''
  const isSeekerRoute = pathname === '/seeker' || pathname.startsWith('/seeker/')
  const isSpacesRoute = pathname === '/spaces' || pathname.startsWith('/spaces/')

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
