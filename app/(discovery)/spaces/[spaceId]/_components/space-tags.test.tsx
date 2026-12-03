import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SpaceTags, type CuratedTagData } from './space-tags'

describe('SpaceTags (STORY-11, TSK-11.6)', () => {
  const curatedTags: CuratedTagData[] = [
    { id: 'wifi_fast', label: 'Wi-Fi: Fast (50+ Mbps)', category: 'wifi' },
    { id: 'outlets_all', label: 'Outlets: Every Seat', category: 'power' },
    { id: 'noise_silent', label: 'Noise: Silent Study', category: 'noise' },
    { id: 'ac_full', label: 'Air Conditioning', category: 'ac' },
  ]

  const customTags = ['espresso-bar', 'ergonomic-chairs', 'quiet-corner']

  it("renders curated amenity tags as a spec sheet under an h2, in the first screen's side panel", () => {
    const html = renderToStaticMarkup(
      <SpaceTags curatedTags={curatedTags} customTags={[]} />,
    )

    expect(html).toContain('data-testid="curated-tags"')
    // The panel sits straight under the first screen's h1, so its blocks are h2s (STORY-17).
    expect(html).toContain('<h2')
    expect(html).not.toContain('<h3')
    expect(html).toContain('Wi-Fi, power and noise specs')
    expect(html).toContain('class="rows rows--spec"')

    // "Wi-Fi: Fast (50+ Mbps)" reads as the row "Wi-Fi" with the value "Fast (50+ Mbps)"
    expect(html).toContain(
      '<span class="rows__name">Wi-Fi</span><span class="rows__value">Fast (50+ Mbps)</span>',
    )
    expect(html).toContain(
      '<span class="rows__name">Outlets</span><span class="rows__value">Every Seat</span>',
    )
    expect(html).toContain(
      '<span class="rows__name">Noise</span><span class="rows__value">Silent Study</span>',
    )
    expect(html.match(/<li>/g)).toHaveLength(curatedTags.length)

    // No custom tags section
    expect(html).not.toContain('data-testid="custom-tags"')
    expect(html).not.toContain('Host custom tags')
  })

  it('names a label with no colon by its category, or "Amenity" when the category is unknown', () => {
    const html = renderToStaticMarkup(
      <SpaceTags
        curatedTags={[
          { id: 'ac_full', label: 'Air Conditioning', category: 'ac' },
          { id: 'unknown_cat', label: 'Lockers', category: 'other' },
          { id: 'no_cat', label: 'Standing Mat' },
        ]}
        customTags={[]}
      />,
    )

    expect(html).toContain(
      '<span class="rows__name">Air</span><span class="rows__value">Air Conditioning</span>',
    )
    expect(html).toContain(
      '<span class="rows__name">Amenity</span><span class="rows__value">Lockers</span>',
    )
    expect(html).toContain(
      '<span class="rows__name">Amenity</span><span class="rows__value">Standing Mat</span>',
    )
  })

  it('renders host custom tags apart from the curated ones, under their own label (D-006)', () => {
    const longCustomTag = 'superlongcustomtagwithoutspace' // 30 chars
    const html = renderToStaticMarkup(
      <SpaceTags curatedTags={[]} customTags={[...customTags, longCustomTag]} />,
    )

    expect(html).toContain('data-testid="custom-tags"')
    expect(html).toContain('<h2')
    expect(html).toContain('Features the Host tagged')
    expect(html).toContain('aria-label="Host custom tags"')
    expect(html.match(/class="sp-tags__chip"/g)).toHaveLength(4)

    // Tags with a visual # prefix that screen readers skip
    const hash = '<span aria-hidden="true">#</span>'
    expect(html).toContain(`${hash}espresso-bar`)
    expect(html).toContain(`${hash}ergonomic-chairs`)
    expect(html).toContain(`${hash}quiet-corner`)
    expect(html).toContain(`${hash}${longCustomTag}`)
    expect(html).not.toMatch(/>#[^<]/)

    // No curated tags section
    expect(html).not.toContain('data-testid="curated-tags"')
  })

  it('custom tags are strictly presentation-only and never function as search filters', () => {
    const html = renderToStaticMarkup(
      <SpaceTags curatedTags={curatedTags} customTags={customTags} />,
    )

    // Contains no anchor links or button filters
    expect(html).not.toContain('<a ')
    expect(html).not.toContain('<button')
    expect(html).not.toContain('href=')
  })

  it('returns null when both curated and custom tag lists are empty', () => {
    const html = renderToStaticMarkup(<SpaceTags curatedTags={[]} customTags={[]} />)
    expect(html).toBe('')
  })
})
