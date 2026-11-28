import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/app/(auth)/actions', () => ({
  signOut: vi.fn(),
}))

import { LogoutButton } from './logout-button'

describe('LogoutButton', () => {
  it('renders a non-submitting Log out trigger button with dialog attributes', () => {
    const html = renderToStaticMarkup(<LogoutButton />)

    expect(html).toContain('type="button"')
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).toContain('>Log out</button>')
    expect(html).not.toContain('<form')
    expect(html).not.toContain('Log out of Worq?')
  })

  it('forwards custom label, className, title, and aria-label to the trigger button', () => {
    const html = renderToStaticMarkup(
      <LogoutButton
        variant="ghost"
        className="custom-logout"
        title="Log out"
        aria-label="Log out"
      >
        Log out and use a different account
      </LogoutButton>,
    )

    expect(html).toContain('custom-logout')
    expect(html).toContain('title="Log out"')
    expect(html).toContain('aria-label="Log out"')
    expect(html).toContain('Log out and use a different account')
  })
})
