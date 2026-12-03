import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PriceTierBadge } from './price-tier-badge'

describe('PriceTierBadge (STORY-08, D-027)', () => {
  it('renders standard labels for all price tiers, each tagged with its tier', () => {
    const freeHtml = renderToStaticMarkup(<PriceTierBadge tier="free" />)
    expect(freeHtml).toContain('Free')
    expect(freeHtml).toContain('price-tier-badge-free')
    expect(freeHtml).toContain('data-tier="free"')

    const budgetHtml = renderToStaticMarkup(<PriceTierBadge tier="budget" />)
    expect(budgetHtml).toContain('Budget')
    expect(budgetHtml).toContain('price-tier-badge-budget')
    expect(budgetHtml).toContain('data-tier="budget"')

    const standardHtml = renderToStaticMarkup(<PriceTierBadge tier="standard" />)
    expect(standardHtml).toContain('Standard')
    expect(standardHtml).toContain('price-tier-badge-standard')
    expect(standardHtml).toContain('data-tier="standard"')

    const premiumHtml = renderToStaticMarkup(<PriceTierBadge tier="premium" />)
    expect(premiumHtml).toContain('Premium')
    expect(premiumHtml).toContain('price-tier-badge-premium')
    expect(premiumHtml).toContain('data-tier="premium"')
  })

  it('gives every tier its own colours, none of them violet (D-031)', () => {
    const classes = (['free', 'budget', 'standard', 'premium'] as const).map(
      (tier) =>
        /class="([^"]*)"/.exec(renderToStaticMarkup(<PriceTierBadge tier={tier} />))?.[1],
    )
    expect(new Set(classes).size).toBe(4)
    for (const c of classes) expect(c).not.toMatch(/purple|violet/)
  })

  it('renders currency symbols when showSymbol is true', () => {
    const budgetHtml = renderToStaticMarkup(<PriceTierBadge tier="budget" showSymbol />)
    expect(budgetHtml).toContain('Budget (₱)')

    const standardHtml = renderToStaticMarkup(
      <PriceTierBadge tier="standard" showSymbol />,
    )
    expect(standardHtml).toContain('Standard (₱₱)')

    const premiumHtml = renderToStaticMarkup(<PriceTierBadge tier="premium" showSymbol />)
    expect(premiumHtml).toContain('Premium (₱₱₱)')

    const freeHtml = renderToStaticMarkup(<PriceTierBadge tier="free" showSymbol />)
    expect(freeHtml).toContain('Free')
    expect(freeHtml).not.toContain('Free (Free)')
  })

  it.each(['free', 'budget', 'standard', 'premium'] as const)(
    '%s uses light colours only, with no dark: classes',
    (tier) => {
      const html = renderToStaticMarkup(<PriceTierBadge tier={tier} />)

      // The app has no dark theme (D-031), so a dark: class would follow the OS setting
      // and turn the badge into a dark pill on the light page (#309).
      expect(html).not.toContain('dark:')
    },
  )
})
