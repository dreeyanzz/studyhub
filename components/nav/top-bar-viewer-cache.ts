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
  cachedViewer = viewer
}
