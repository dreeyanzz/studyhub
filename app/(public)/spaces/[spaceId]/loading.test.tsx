import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import SpaceProfileLoading from './loading'

describe('SpaceProfileLoading (/spaces/[spaceId]/loading.tsx)', () => {
  it('renders an accessible loading status, visible indicator, and back link to /spaces', () => {
    const html = renderToStaticMarkup(<SpaceProfileLoading />)

    expect(html).toContain('data-testid="space-profile-loading"')
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('Loading space details…')
    expect(html).toContain('href="/spaces"')
    expect(html).toContain('Back to search')
  })
})
