import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { AdminMobileHeader } from './admin-mobile-header'

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
}))

describe('AdminMobileHeader (STORY-17)', () => {
  it('renders Administrator Console branding, pending count, and mobile navigation tabs', () => {
    const html = renderToStaticMarkup(<AdminMobileHeader pendingCount={3} />)

    expect(html).toContain('Administrator Console')
    expect(html).toContain('Verification (3)')
    expect(html).toContain('href="/admin"')
    expect(html).toContain('href="/admin/verification"')
    expect(html).toContain('href="/admin/moderation"')
    expect(html).toContain('href="/admin/payments"')
    expect(html).toContain('href="/admin/map"')
    expect(html).toContain('Log out')
  })
})
