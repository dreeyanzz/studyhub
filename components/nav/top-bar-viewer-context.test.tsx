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

import { writeCachedViewer } from './top-bar-viewer-cache'
import { SeekerDiscoveryTopBar, TopBarViewerProvider } from './top-bar-viewer-context'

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
      const html = renderToStaticMarkup(
        <TopBarViewerProvider>
          <SeekerDiscoveryTopBar />
        </TopBarViewerProvider>,
      )
      expect(html).toBe('')
    },
  )

  it('renders SeekerTopBar immediately on /seeker without flashing guest links', () => {
    pathname.current = '/seeker'
    const html = renderToStaticMarkup(
      <TopBarViewerProvider>
        <SeekerDiscoveryTopBar />
      </TopBarViewerProvider>,
    )

    expect(html).toContain('aria-label="Seeker portal"')
    expect(html).toContain('href="#main-content"')
    expect(html).toMatch(/<a[^>]*href="\/seeker"[^>]*aria-current="page"/)
    expect(html).not.toContain('href="/login"')
  })

  it('marks Reservations active on /seeker/reservations', () => {
    pathname.current = '/seeker/reservations'
    const html = renderToStaticMarkup(
      <TopBarViewerProvider>
        <SeekerDiscoveryTopBar />
      </TopBarViewerProvider>,
    )

    expect(html).toContain('aria-label="Seeker portal"')
    expect(html).toMatch(/<a[^>]*href="\/seeker\/reservations"[^>]*aria-current="page"/)
  })

  it('renders the guest top bar on /spaces for signed-out visitors', () => {
    pathname.current = '/spaces'
    const html = renderToStaticMarkup(
      <TopBarViewerProvider>
        <SeekerDiscoveryTopBar />
      </TopBarViewerProvider>,
    )

    expect(html).toContain('href="/login"')
    expect(html).toContain('href="#top"')
    expect(html).not.toContain('aria-label="Seeker portal"')
  })

  it('renders SeekerTopBar with Spaces active on /spaces when primed as a Seeker', () => {
    stubCookie('sb-local-auth-token=fake-token')
    writeCachedViewer({
      status: 'seeker',
      profile: { full_name: 'Ana Santos', phone_number: null, avatar_url: null },
      email: 'ana@example.test',
      notifications: [],
    })
    pathname.current = '/spaces'

    const html = renderToStaticMarkup(
      <TopBarViewerProvider>
        <SeekerDiscoveryTopBar />
      </TopBarViewerProvider>,
    )

    expect(html).toContain('aria-label="Seeker portal"')
    expect(html).toContain('href="#top"')
    expect(html).toContain('Ana Santos')
    expect(html).toMatch(/<a[^>]*href="\/spaces"[^>]*aria-current="page"/)
  })

  it('renders HostTopBar on /spaces when primed as a Host', () => {
    stubCookie('sb-local-auth-token=fake-token')
    writeCachedViewer({
      status: 'host',
      displayName: 'Host User',
      email: 'host@example.test',
      avatarUrl: null,
      notifications: [],
    })
    pathname.current = '/spaces'

    const html = renderToStaticMarkup(
      <TopBarViewerProvider>
        <SeekerDiscoveryTopBar />
      </TopBarViewerProvider>,
    )

    expect(html).toContain('aria-label="Host portal"')
    expect(html).toContain('Host User')
  })
})
