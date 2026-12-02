import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SiteFooter } from './site-footer'

// The public shell's footer (STORY-02) on /spaces, /for-hosts and /privacy. These checks lived in
// the landing page's test until STORY-17 gave the landing page its own footer.
describe('SiteFooter (STORY-02, STORY-17)', () => {
  it('links discovery and the Host entry points (FR-1.1)', () => {
    const html = renderToStaticMarkup(<SiteFooter />)

    expect(html).toMatch(/<a[^>]*href="\/spaces"[^>]*>Find a Space<\/a>/)
    expect(html).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>For Hosts<\/a>/)
    expect(html).toMatch(/<a[^>]*href="\/register\?role=host"[^>]*>Become a Host<\/a>/)
  })

  it('never tells visitors the product is a sandbox, a demo, or limited to one region', () => {
    const html = renderToStaticMarkup(<SiteFooter />)

    expect(html).not.toMatch(/sandbox|illustrative|\bdemo\b|no real money|Metro Cebu/i)
  })
})
