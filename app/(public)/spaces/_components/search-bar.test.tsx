import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SearchBar } from './search-bar'

describe('SearchBar component (STORY-08, FR-1.1, D-031)', () => {
  it('renders search input, Use my location button, and Metro Cebu quick campus chips when empty', () => {
    const html = renderToStaticMarkup(
      <SearchBar query="" onSearchChange={() => {}} onLocationSelect={() => {}} />,
    )

    expect(html).toContain('discovery-search-bar')
    expect(html).toContain('placeholder="Search campus, street, or Space…"')
    expect(html).toContain('use-my-location-button')
    expect(html).toContain('aria-label="Use my location"')
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain('Quick campus searches')
    expect(html).toContain('>USC<')
    expect(html).toContain('>IT Park<')
    expect(html).toContain('>Lahug<')
    expect(html).toContain('>CIT-U<')
  })

  it('displays campus match banner when query resolves a Cebu campus', () => {
    const html = renderToStaticMarkup(
      <SearchBar query="USC TC" onSearchChange={() => {}} onLocationSelect={() => {}} />,
    )

    expect(html).toContain('active-campus-banner')
    expect(html).toContain('University of San Carlos - Talamban Campus')
    expect(html).toContain('clear-search-button')
  })

  it('displays active user coordinates banner when lat and lng are provided', () => {
    const html = renderToStaticMarkup(
      <SearchBar
        query=""
        lat={10.354}
        lng={123.9114}
        onSearchChange={() => {}}
        onLocationSelect={() => {}}
      />,
    )

    expect(html).toContain('active-location-banner')
    expect(html).toContain('Showing Spaces near your location (2 km radius)')
    expect(html).toContain('aria-label="Clear near me filter"')
    expect(html).toContain('aria-pressed="true"')
  })
})
