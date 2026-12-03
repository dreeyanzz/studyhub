import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import SpaceProfileLoading from './loading'

describe('SpaceProfileLoading (/spaces/[spaceId]/loading.tsx)', () => {
  it("renders an accessible loading status over the profile's own frames (STORY-17)", () => {
    const html = renderToStaticMarkup(<SpaceProfileLoading />)

    expect(html).toContain('data-testid="space-profile-loading"')
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('Loading space details…')
    // the skeleton frames are hidden from screen readers; the status says it all
    expect(html.match(/aria-hidden="true"/g)?.length).toBeGreaterThanOrEqual(2)
    expect(html).not.toContain('<a ')
  })
})
