import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import {
  FooterHowItWorksLink,
  FooterHowItWorksLinkView,
} from './footer-how-it-works-link'

describe('FooterHowItWorksLink (STORY-03 landing redirect)', () => {
  it('links guests to the landing page section', () => {
    const html = renderToStaticMarkup(<FooterHowItWorksLinkView signedIn={false} />)
    expect(html).toContain('href="/#how-it-works"')
    expect(html).toContain('How it works')
  })

  it('renders nothing for signed-in visitors, whom / redirects to their dashboard', () => {
    expect(renderToStaticMarkup(<FooterHowItWorksLinkView signedIn />)).toBe('')
  })

  it('server-renders the guest link, so the cached page keeps it', () => {
    const html = renderToStaticMarkup(<FooterHowItWorksLink className="link" />)
    expect(html).toContain('href="/#how-it-works"')
    expect(html).toContain('class="link"')
  })
})
