import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LandingFooter } from './_components/landing-footer'
import { LandingNav } from './_components/landing-nav'
import Home from './page'

const home = () => renderToStaticMarkup(<Home />)
const nav = () => renderToStaticMarkup(<LandingNav />)
const footer = () => renderToStaticMarkup(<LandingFooter />)

describe('landing page (STORY-17)', () => {
  it('sends the main action, "Find a seat", to /spaces from the nav, the hero and the close (FR-1.1)', () => {
    for (const html of [nav(), home(), footer()]) {
      expect(html).toMatch(/<a[^>]*href="\/spaces"[^>]*>Find a seat/)
    }
  })

  it('keeps the page Seeker-centered: Hosts get one section link and the footer, never the hero (STORY-17)', () => {
    const html = home()
    const hero = html.slice(0, html.indexOf('id="spaces"'))

    expect(hero).not.toContain('/for-hosts')
    expect(hero).not.toContain('/register?role=host')
    expect(html).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>See Worq for Hosts<\/a>/)
    expect(footer()).toMatch(/<a[^>]*href="\/for-hosts"[^>]*>For Hosts<\/a>/)
    expect(footer()).toMatch(
      /<a[^>]*href="\/register\?role=host"[^>]*>Become a Host<\/a>/,
    )
  })

  it('keeps the #how-it-works anchor that the shared site footer links to', () => {
    expect(home()).toContain('id="how-it-works"')
    expect(home()).toContain('id="faq"')
  })

  it('shows the seat map states and the Host freshness line (FR-4, D-049)', () => {
    const html = home()

    for (const state of ['Available', 'Pending Payment', 'Reserved', 'Occupied']) {
      expect(html).toContain(state)
    }
    expect(html).toContain('Host-updated · 4 min ago')
  })

  it('states only the hold facts the code enforces: ₱50, 10 minutes, 15 to 120 minutes, one hold (D-049, D-067)', () => {
    const html = home()

    expect(html).toContain('₱50')
    expect(html).toContain('Pay within 10 minutes')
    expect(html).toContain('Choose 15 to 120 minutes.')
    expect(html).toContain('One active hold per Seeker.')
    expect(html).not.toMatch(/Sprint \d|coming next/)
  })

  it('links the nav filters to real /spaces query values (STORY-08)', () => {
    const html = nav()

    expect(html).toContain('href="/spaces?tags=noise_silent"')
    expect(html).toContain('href="/spaces?hours=open_now"')
    expect(html).toContain('href="/spaces?hours=open_24h"')
  })

  it('never tells visitors the product is a sandbox, a demo, illustrative, or limited to one region', () => {
    for (const html of [home(), nav(), footer()]) {
      expect(html).not.toMatch(/sandbox|illustrative|\bdemo\b|no real money|Metro Cebu/i)
    }
  })

  it('aligns footer and section copy with D-101, and emits valid row/status classes', () => {
    const html = home()
    const foot = footer()

    expect(foot).toContain('Explore Verified Spaces on the map.')
    expect(foot).not.toContain('Browse every Space without an account.')
    expect(foot).toMatch(/<a[^>]*href="\/login"[^>]*>Log in<\/a>/)
    expect(foot).toMatch(/<a[^>]*href="\/register"[^>]*>Sign up<\/a>/)
    expect(html).toContain('then log in to open a Space')
    // No FAQ promises an Administrator contact button the reservation page does not have.
    expect(html).not.toContain('What if a Host cannot honor my hold?')
    expect(html).toContain('Seat S7 is on hold (Pending Payment) with 09:42 left to pay.')
    expect(html).toContain('class="ui-win__row is-on"')
    expect(html).toContain('class="ui-win__st is-done"')
    expect(html).toContain('class="ui-win__st is-you"')
    expect(html).not.toContain('ui-win__rowis-on')
    expect(html).not.toContain('ui-win__stis-done')
  })
})
