import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { AdminSidebar } from './admin-sidebar'

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
}))

describe('AdminSidebar (STORY-17)', () => {
  it('renders Worq Administrator console branding, pending count, and all 4 management portal links without redundant user profile', () => {
    const html = renderToStaticMarkup(<AdminSidebar pendingCount={4} />)

    // Branding and pending count
    expect(html).toContain('Worq')
    expect(html).toContain('Administrator')
    expect(html).toContain('Administrator Console')
    expect(html).toContain('4')

    // Navigation links (Dashboard + 3 portals)
    expect(html).toContain('href="/admin"')
    expect(html).toContain('href="/admin/verification"')
    expect(html).toContain('href="/admin/moderation"')
    expect(html).toContain('href="/admin/payments"')
    expect(html).toContain('Dashboard')
    expect(html).toContain('Space Verification')
    expect(html).toContain('Review Moderation')
    expect(html).toContain('Payments &amp; Refunds')

    // No duplicate h1 in the sidebar
    expect(html).not.toMatch(/<h1[^>]*>Worq<\/h1>/)
    expect(html).not.toContain('<h1')
  })

  it('renders shortcuts, collapse toggle, and accessible log out button without internal SRS codes', () => {
    const html = renderToStaticMarkup(<AdminSidebar pendingCount={0} />)

    expect(html).toContain('href="/admin/map"')
    expect(html).not.toContain('target="_blank"')
    expect(html).not.toContain('rel="noopener noreferrer"')
    expect(html).not.toContain('opens in new tab')
    expect(html).toContain('View Discovery Map')
    expect(html).toContain('aria-label="Collapse sidebar (Ctrl+B)"')
    expect(html).toContain('Log out')
    expect(html).not.toContain('FR-5.1')
  })
})
