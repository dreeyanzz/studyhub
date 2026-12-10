import type { PortalNotificationItem } from '@/components/notifications/notification-bell'

import type { SeekerTopBarProfile } from './seeker-top-bar'

export type ResolvedViewer =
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

// Browser-only memory of who the top bar last showed, so PublicTopBar's first render on
// /spaces, a Space profile, /for-hosts or /privacy is the signed-in person's own bar
// instead of the visitor's bar it would show until its session check answers. It is only
// written from effects, so the server never fills it and one request never sees another's.
let cachedViewer: ResolvedViewer | null = null
const listeners = new Set<() => void>()

function isSameViewer(a: ResolvedViewer | null, b: ResolvedViewer | null): boolean {
  if (a === b) return true
  if (!a || !b || a.status !== b.status) return false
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
 * The supabase/ssr session cookie (`sb-<project>-auth-token`, chunked as `.0`, `.1`
 * when large). The Log out Server Action deletes it, so a cached Host or Seeker is never
 * shown again after sign-out, even though the browser client hears no SIGNED_OUT event.
 */
export function hasSessionCookie(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie
    .split(';')
    .some((part) => /^sb-.+-auth-token(\.\d+)?=/.test(part.trim()))
}

/** The cached viewer, or null when there is none or the session cookie is gone. */
export function readCachedViewer(): ResolvedViewer | null {
  if (!cachedViewer) return null
  if (cachedViewer.status !== 'guest' && !hasSessionCookie()) {
    cachedViewer = null
    return null
  }
  return cachedViewer
}

export function writeCachedViewer(viewer: ResolvedViewer | null): void {
  if (isSameViewer(cachedViewer, viewer)) return
  cachedViewer = viewer
  listeners.forEach((listener) => listener())
}

export function subscribeCachedViewer(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getCachedViewerSnapshot(): ResolvedViewer | null {
  return readCachedViewer()
}

export function getServerViewerSnapshot(): ResolvedViewer | null {
  return null
}
