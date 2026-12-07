import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { isCardBodyClick, SpaceCard } from './space-card'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'

describe('SpaceCard component (STORY-08, FR-1.1, D-003, STORY-17)', () => {
  const mockSpace: VerifiedSpaceSearchResult = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Quiet Nook Cafe',
    description: 'Cozy study desks with dedicated power outlets.',
    address: '123 Gorordo Ave, Cebu City',
    opens_at: '08:00:00',
    closes_at: '22:00:00',
    latitude: 10.3157,
    longitude: 123.8854,
    price_tier: 'budget',
    distance_km: 0.8,
    curated_tags: [
      { id: 'wifi_fast', label: 'Wi-Fi: Fast (50+ Mbps)', category: 'wifi' },
      { id: 'outlets_all', label: 'Outlets: Every Seat', category: 'power' },
    ],
    custom_tags: ['Espresso', 'Silent Area'],
    review_count: 2,
    avg_overall: 4.25,
  }

  it('renders the name, price tier, rating, address, distance, tags, hours and the seat link', () => {
    const html = renderToStaticMarkup(<SpaceCard space={mockSpace} isOpen />)

    // Card heading sits directly under the page's h1 (Search for Spaces).
    expect(html).toContain('<h2')
    expect(html).toContain('Quiet Nook Cafe')
    expect(html).toContain('123 Gorordo Ave, Cebu City')
    expect(html).toContain('0.8 km')
    expect(html).toContain('Budget')
    expect(html).toContain('Wi-Fi: Fast (50+ Mbps)')
    expect(html).toContain('Open · 8 AM–10 PM')
    expect(html).toContain('4.3 · 2 reviews')
    expect(html).toContain('aria-label="Overall 4.3 out of 5, from 2 reviews"')
    expect(html).toContain('href="/spaces/11111111-1111-4111-8111-111111111111"')
    expect(html).toContain('Inspect seats')
  })

  it('renders "No reviews yet" when review_count is 0 (STORY-13, TSK-13.4)', () => {
    const html = renderToStaticMarkup(
      <SpaceCard space={{ ...mockSpace, review_count: 0, avg_overall: null }} />,
    )
    expect(html).toContain('No reviews yet')
    expect(html).not.toContain('Overall')
  })

  it('marks the active card for its accent outline', () => {
    expect(renderToStaticMarkup(<SpaceCard space={mockSpace} isActive />)).toContain(
      'data-active="true"',
    )
    expect(renderToStaticMarkup(<SpaceCard space={mockSpace} />)).not.toContain(
      'data-active',
    )
  })

  it('shows the count of open units when the search returns it', () => {
    const open = renderToStaticMarkup(
      <SpaceCard space={{ ...mockSpace, total_units: 8, available_units: 5 }} />,
    )
    expect(open).toContain('5/8 open')
    expect(open).toContain('data-tone="open"')

    const full = renderToStaticMarkup(
      <SpaceCard space={{ ...mockSpace, total_units: 8, available_units: 0 }} />,
    )
    expect(full).toContain('Full')
    expect(full).toContain('data-tone="full"')
  })

  it('handles 24 hours format properly', () => {
    const space24h: VerifiedSpaceSearchResult = {
      ...mockSpace,
      opens_at: '00:00:00',
      closes_at: '00:00:00',
      distance_km: null,
    }
    const html = renderToStaticMarkup(<SpaceCard space={space24h} isOpen />)
    expect(html).toContain('Open · 24h')
    expect(html).not.toContain('distance-')
  })

  it('shows Open or Closed status on the card (STORY-17)', () => {
    const openHtml = renderToStaticMarkup(<SpaceCard space={mockSpace} isOpen={true} />)
    expect(openHtml).toContain('data-open="true"')
    expect(openHtml).not.toContain('Closed')

    const closedHtml = renderToStaticMarkup(
      <SpaceCard space={mockSpace} isOpen={false} />,
    )
    expect(closedHtml).toContain('Closed · 8 AM–10 PM')
    expect(closedHtml).toContain('data-open="false"')
  })

  it('shows the cover photo inside the media frame', () => {
    const html = renderToStaticMarkup(
      <SpaceCard
        space={{
          ...mockSpace,
          cover_photo_url:
            'https://example.supabase.co/storage/v1/object/public/space-photos/a/1.jpg',
        }}
      />,
    )
    expect(html).toContain('class="wq-card__media"')
    expect(html).toContain('alt="Quiet Nook Cafe study room"')
    expect(html).not.toContain('space-art')
  })

  it("shows the Space's own artwork, with its initials, while it has no photos (STORY-17)", () => {
    const html = renderToStaticMarkup(<SpaceCard space={mockSpace} />)
    expect(html).toContain('wq-card__media--art')
    expect(html).toContain('class="space-art"')
    expect(html).toContain('data-variant="card"')
    expect(html).toContain('>QN<')
    expect(html).not.toContain('<img')
  })
})

describe('isCardBodyClick (card click centres the map, FR-1.1)', () => {
  const target = (closestMatch: object | null) => ({ closest: () => closestMatch })

  it('is true for a click on the card itself', () => {
    expect(isCardBodyClick(target(null) as unknown as EventTarget)).toBe(true)
  })

  it('is false for a click on a link or button, which open the profile page instead', () => {
    expect(isCardBodyClick(target({}) as unknown as EventTarget)).toBe(false)
  })

  it('is false with no element target', () => {
    expect(isCardBodyClick(null)).toBe(false)
    expect(isCardBodyClick({} as EventTarget)).toBe(false)
  })
})

describe('SpaceCard selection affordance (FR-1.1)', () => {
  const space = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Quiet Nook Cafe',
    description: null,
    address: '123 Gorordo Ave, Cebu City',
    opens_at: '08:00:00',
    closes_at: '22:00:00',
    latitude: 10.3157,
    longitude: 123.8854,
    price_tier: 'budget',
    distance_km: null,
    curated_tags: [],
    custom_tags: [],
    review_count: 0,
    avg_overall: null,
  } satisfies VerifiedSpaceSearchResult

  it('shows a pointer only when the card can select a Space', () => {
    expect(
      renderToStaticMarkup(<SpaceCard space={space} onSelect={() => {}} />),
    ).toContain('wq-card--selectable')
    expect(renderToStaticMarkup(<SpaceCard space={space} />)).not.toContain(
      'wq-card--selectable',
    )
  })
})
