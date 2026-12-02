import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PortalFooter } from './portal-footer'

describe('PortalFooter (STORY-17, #483, #482)', () => {
  const html = renderToStaticMarkup(<PortalFooter />)

  it('is one footer landmark with one Footer navigation', () => {
    expect(html.match(/<footer/g)).toHaveLength(1)
    expect(html.match(/<nav/g)).toHaveLength(1)
    expect(html).toContain('aria-label="Footer"')
  })

  it('links to the public map, the Host page and the privacy policy', () => {
    const links = [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(
      ([, href, label]) => [href, label],
    )
    expect(links).toEqual([
      ['/spaces', 'Find a Space'],
      ['/for-hosts', 'For Hosts'],
      ['/privacy', 'Privacy policy'],
    ])
  })

  it('leaves out the guest-only Log in and Sign up links', () => {
    expect(html).not.toContain('/login')
    expect(html).not.toContain('/register')
  })

  it('gives every link a 48 x 48 px target (SRS §3.2.2)', () => {
    const anchors = html.match(/<a [^>]*>/g) ?? []
    expect(anchors).toHaveLength(3)
    for (const anchor of anchors) expect(anchor).toContain('min-h-12 min-w-12')
  })

  it('stays honest that payments are sandboxed (D-005)', () => {
    expect(html).toContain(
      'Reservation fees run in sandbox mode, so no real money moves.',
    )
  })
})
