import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { AdminSidebar } from './admin-sidebar'

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
}))

describe('AdminSidebar (STORY-17)', () => {
  it('renders administrator name, pending count, and navigation links', () => {
    const html = renderToStaticMarkup(
      <AdminSidebar displayName="Admin Jane" pendingCount={4} />,
    )

    // Identity and pending count
    expect(html).toContain('Admin Jane')
    expect(html).toContain('Administrator')
    expect(html).toContain('4')

    // Navigation links
    expect(html).toContain('href="/admin"')
    expect(html).toContain('href="/admin/moderation"')
    expect(html).toContain('href="/admin/payments"')
    expect(html).toContain('Space Verification')
    expect(html).toContain('Review Moderation')
    expect(html).toContain('Payments &amp; Refunds')

    // No duplicate h1 in the sidebar
    expect(html).not.toMatch(/<h1[^>]*>Worq<\/h1>/)
    expect(html).not.toContain('<h1')
  })

  it('renders shortcuts, collapse toggle, and accessible log out button without internal SRS codes', () => {
    const html = renderToStaticMarkup(
      <AdminSidebar displayName="Admin John" pendingCount={0} />,
    )

    expect(html).toContain('href="/admin/map"')
    expect(html).not.toContain('target="_blank"')
    expect(html).not.toContain('rel="noopener noreferrer"')
    expect(html).not.toContain('opens in new tab')
    expect(html).toContain('View Discovery Map')
    expect(html).toContain('aria-label="Collapse sidebar (Ctrl+B)"')
    expect(html).toContain('Log out')
    expect(html).not.toContain('FR-5.1')
  })

  it('links to the Seeker and Host portals an Administrator may open (D-032, #481)', () => {
    const html = renderToStaticMarkup(
      <AdminSidebar displayName="Admin John" pendingCount={0} />,
    )

    for (const [href, label] of [
      ['/seeker', 'Seeker portal'],
      ['/host', 'Host portal'],
    ]) {
      const link = html.match(new RegExp(`<a[^>]*href="${href}"[^>]*>.*?</a>`))?.[0] ?? ''
      expect(link).toContain(label)
      expect(link).toContain('min-h-[48px]')
    }
  })
})
