import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SiteFooter } from './_components/site-footer'
import { SiteHeader } from './_components/site-header'
import Home from './page'

describe('public landing page (STORY-02, STORY-17)', () => {
  it('provides Seeker-first navigation in the header and discovery/host routes in the footer (FR-1.1)', () => {
    const headerHtml = renderToStaticMarkup(<SiteHeader />)
    const footerHtml = renderToStaticMarkup(<SiteFooter />)

    expect(headerHtml).toMatch(/<a[^>]*href="\/spaces"[^>]*>Find a Space<\/a>/)
    expect(headerHtml).toMatch(/<a[^>]*href="\/#how-it-works"[^>]*>How it Works<\/a>/)
    expect(headerHtml).not.toContain('For Hosts')
    expect(headerHtml).not.toContain('href="/#for-hosts"')

    expect(footerHtml).toMatch(/<a[^>]*href="\/spaces"[^>]*>Find a Space<\/a>/)
    expect(footerHtml).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>For Hosts<\/a>/)
    expect(footerHtml).toMatch(
      /<a[^>]*href="\/register\?role=host"[^>]*>Become a Host<\/a>/,
    )
  })

  it('keeps the landing page Seeker-centered with no Host showcase banner (Host entry stays in the footer)', () => {
    const footerHtml = renderToStaticMarkup(<SiteFooter />)
    const homeHtml = renderToStaticMarkup(<Home />)

    expect(homeHtml).not.toContain('id="for-hosts"')
    expect(homeHtml).not.toContain('href="/for-hosts"')
    expect(homeHtml).not.toContain('href="/register?role=host"')
    expect(homeHtml).toContain('Explore Spaces')
    expect(homeHtml).toContain('Create a free account')
    expect(footerHtml).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>For Hosts<\/a>/)
  })

  it('provides a plain GET hero search form to /spaces and centered Get Started CTA (SRS §3.7.1, STORY-08, STORY-17)', () => {
    const html = renderToStaticMarkup(<Home />)

    expect(html).toMatch(/<form[^>]*action="\/spaces"[^>]*method="get"/)
    expect(html).toMatch(/<input[^>]*name="q"/)
    expect(html).toContain('Lock in your focus.')
    expect(html).toContain('href="/register"')
    expect(html).toContain('Get Started')
  })

  it('keeps illustrative atmosphere and omits footer status pills and placeholder roadmap claims (D-002, D-033)', () => {
    const homeHtml = renderToStaticMarkup(<Home />)
    const footerHtml = renderToStaticMarkup(<SiteFooter />)

    expect(homeHtml).toContain('The reading room')
    expect(homeHtml).toContain('Snap-Grid Seat Map')
    expect(homeHtml).toContain('Reserve-Now Holds')
    expect(footerHtml).not.toContain('Metro Cebu · Verified Spaces')
    expect(footerHtml).not.toContain(
      'Reservation fees run in sandbox mode, so no real money moves.',
    )
    expect(homeHtml).not.toMatch(/Sprint \d/)
    expect(homeHtml).not.toContain('coming next')
  })

  it('never tells visitors the product is a sandbox, a demo, illustrative, or limited to one region', () => {
    const pages = [
      renderToStaticMarkup(<Home />),
      renderToStaticMarkup(<SiteHeader />),
      renderToStaticMarkup(<SiteFooter />),
    ]

    for (const html of pages) {
      expect(html).not.toMatch(/sandbox|illustrative|\bdemo\b|no real money|Metro Cebu/i)
    }
  })
})
