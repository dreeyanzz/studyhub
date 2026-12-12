import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

const pathname = vi.hoisted(() => ({ current: '/seeker' }))

vi.mock('next/navigation', () => ({
  usePathname: () => pathname.current,
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useLinkStatus: () => ({ pending: false }),
}))

vi.mock('@/components/notifications/notification-bell', () => ({
  NotificationBell: () => <button type="button">Notifications</button>,
}))

vi.mock('@/app/(dashboard)/seeker/_components/seeker-profile-dialog', () => ({
  SeekerProfileDialog: ({ profile }: { profile: { full_name: string | null } }) => (
    <button type="button">{profile.full_name ?? 'Profile'}</button>
  ),
}))

vi.mock('@/app/(dashboard)/host/_components/host-nav', () => ({
  HostNav: () => <nav aria-label="Host portal">Host nav</nav>,
  HostMobileMenu: () => null,
}))

vi.mock('@/app/(dashboard)/host/_components/host-profile-menu', () => ({
  HostProfileMenu: ({ displayName }: { displayName: string }) => (
    <button type="button">{displayName}</button>
  ),
}))

import {
  getCachedViewerSnapshot,
  getServerViewerSnapshot,
  subscribeCachedViewer,
  writeCachedViewer,
} from './top-bar-viewer-cache'
import { SeekerDiscoveryTopBar } from './top-bar-viewer-context'

const originalDocument = globalThis.document

function stubCookie(cookie: string) {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie },
  })
}

afterEach(() => {
  writeCachedViewer(null)
  if (originalDocument === undefined) {
    Reflect.deleteProperty(globalThis, 'document')
  } else {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: originalDocument,
    })
  }
})

describe('SeekerDiscoveryTopBar', () => {
  it.each(['/', '/login', '/register', '/for-hosts', '/privacy', '/host', '/admin'])(
    'renders nothing on unmanaged route %s',
    (route) => {
      pathname.current = route
      const html = renderToStaticMarkup(<SeekerDiscoveryTopBar />)
      expect(html).toBe('')
    },
  )

  it('renders SeekerTopBar immediately on /seeker without flashing guest links', () => {
    pathname.current = '/seeker'
    const html = renderToStaticMarkup(<SeekerDiscoveryTopBar />)

    expect(html).toContain('aria-label="Seeker portal"')
    expect(html).toContain('href="#main-content"')
    expect(html).toMatch(/<a[^>]*href="\/seeker"[^>]*aria-current="page"/)
    expect(html).not.toContain('href="/login"')
  })

  it('marks Reservations active on /seeker/reservations', () => {
    pathname.current = '/seeker/reservations'
    const html = renderToStaticMarkup(<SeekerDiscoveryTopBar />)

    expect(html).toContain('aria-label="Seeker portal"')
    expect(html).toMatch(/<a[^>]*href="\/seeker\/reservations"[^>]*aria-current="page"/)
  })

  it('renders the guest top bar on /spaces during SSR (hydration-safe)', () => {
    pathname.current = '/spaces'
    const html = renderToStaticMarkup(<SeekerDiscoveryTopBar />)

    expect(html).toContain('href="/login"')
    expect(html).toContain('href="#top"')
    expect(html).not.toContain('aria-label="Seeker portal"')
  })

  it('notifies subscribers when viewer store updates and returns null for server snapshot', () => {
    stubCookie('sb-local-auth-token=fake-token')
    const listener = vi.fn()
    const unsubscribe = subscribeCachedViewer(listener)

    expect(getServerViewerSnapshot()).toBeNull()

    writeCachedViewer({
      status: 'seeker',
      profile: { full_name: 'Ana Santos', phone_number: null, avatar_url: null },
      email: 'ana@example.test',
      notifications: [],
    })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(getCachedViewerSnapshot()?.status).toBe('seeker')

    // Writing an identical viewer should be a no-op (no redundant re-renders).
    writeCachedViewer({
      status: 'seeker',
      profile: { full_name: 'Ana Santos', phone_number: null, avatar_url: null },
      email: 'ana@example.test',
      notifications: [],
    })
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
  })
})
