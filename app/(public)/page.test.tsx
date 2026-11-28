import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SiteFooter } from './_components/site-footer'
import { SiteHeader } from './_components/site-header'
import Home from './page'

describe('public landing page (STORY-02, STORY-17)', () => {
  it('provides smooth in-page anchor navigation from the header and discovery/host routes from the footer (FR-1.1)', () => {
    const headerHtml = renderToStaticMarkup(<SiteHeader />)
    const footerHtml = renderToStaticMarkup(<SiteFooter />)

    expect(headerHtml).toMatch(/<a[^>]*href="\/#how-it-works"[^>]*>How it Works<\/a>/)
    expect(headerHtml).toMatch(/<a[^>]*href="\/#for-seekers"[^>]*>For Seekers<\/a>/)
    expect(headerHtml).toMatch(/<a[^>]*href="\/#for-hosts"[^>]*>For Hosts<\/a>/)

    expect(footerHtml).toMatch(/<a[^>]*href="\/spaces"[^>]*>Find a Space<\/a>/)
    expect(footerHtml).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>For Hosts<\/a>/)
  })

  it('routes Hosts to /for-hosts from the landing banner and footer', () => {
    const footerHtml = renderToStaticMarkup(<SiteFooter />)
    const homeHtml = renderToStaticMarkup(<Home />)

    expect(footerHtml).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>For Hosts<\/a>/)
    expect(homeHtml).toContain('href="/for-hosts"')
    expect(homeHtml).toContain('href="/register?role=host"')
  })

  it('provides a plain GET hero search form to /spaces and centered Get Started CTA (SRS §3.7.1, STORY-08, STORY-17)', () => {
    const html = renderToStaticMarkup(<Home />)

    expect(html).toMatch(/<form[^>]*action="\/spaces"[^>]*method="get"/)
    expect(html).toMatch(/<input[^>]*name="q"/)
    expect(html).toContain('Lock in your focus.')
    expect(html).toContain('href="/register"')
    expect(html).toContain('Get Started')
  })

  it('keeps illustrative atmosphere and honest sandbox copy in footer without placeholder roadmap claims (D-002, D-005, D-033)', () => {
    const homeHtml = renderToStaticMarkup(<Home />)
    const footerHtml = renderToStaticMarkup(<SiteFooter />)

    expect(homeHtml).toContain('The reading room')
    expect(homeHtml).toContain('Snap-Grid Seat Map')
    expect(homeHtml).toContain('Reserve-Now Holds')
    expect(footerHtml).toContain('sandbox')
    expect(homeHtml).not.toMatch(/Sprint \d/)
    expect(homeHtml).not.toContain('coming next')
  })
})
