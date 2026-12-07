import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DiscoveryShell, normalizeDiscoveryQuery } from './discovery-shell'
import { FilterDrawer } from './filter-drawer'
import { FilterPanel } from './filter-panel'
import { SearchBar } from './search-bar'
import { SpaceCardList } from './space-card-list'
import type { VerifiedSpaceSearchResult } from '@/lib/data/spaces'

// These tests read server-rendered markup: names, roles, live regions and copy. Markup can't
// show a size (the 48 px targets of D-031 now come from discovery.css, not utility classes), an
// overflow or where focus goes, so e2e/discovery-a11y.spec.ts measures those in a browser at
// 360, 768 and 1024 px (TSK-08.6).

/** The opening tag of the element with this data-testid. */
function tagOf(html: string, testId: string): string {
  const tag = new RegExp(`<[^>]*data-testid="${testId}"[^>]*>`).exec(html)?.[0]
  if (!tag) throw new Error(`no element with data-testid="${testId}"`)
  return tag
}

/** Every data-testid in the markup that starts with this prefix. */
function testIdsStartingWith(html: string, prefix: string): string[] {
  return [...html.matchAll(new RegExp(`data-testid="(${prefix}[^"]*)"`, 'g'))].map(
    (m) => m[1] ?? '',
  )
}

/** The element is a real button or link with a name a screen reader can read. */
function expectNamedControl(html: string, testId: string) {
  const tag = tagOf(html, testId)
  expect(tag, testId).toMatch(/^<(button|a)\b/)
  const label = /aria-label="([^"]+)"/.exec(tag)?.[1]
  const text = new RegExp(`data-testid="${testId}"[^>]*>([\\s\\S]*?)</(button|a)>`)
    .exec(html)?.[1]
    ?.replace(/<[^>]+>/g, '')
    .trim()
  expect(label || text, testId).toBeTruthy()
}

describe('Discovery accessibility markup (TSK-08.6, D-003, D-031)', () => {
  const sampleSpaces: VerifiedSpaceSearchResult[] = [
    {
      id: 'space-test-1',
      name: 'Campus Study Hub',
      description: 'Quiet desks near USC TC',
      address: 'Talamban, Cebu City',
      opens_at: '08:00:00',
      closes_at: '23:00:00',
      latitude: 10.354,
      longitude: 123.9114,
      price_tier: 'budget',
      distance_km: 0.3,
      curated_tags: [
        { id: 'wifi_fast', label: 'Wi-Fi: Fast (50+ Mbps)', category: 'wifi' },
        { id: 'outlets_all', label: 'Outlets: Every Seat', category: 'power' },
      ],
      custom_tags: ['quiet-zone'],
      review_count: 2,
      avg_overall: 4.5,
    },
    {
      id: 'space-test-2',
      name: 'Downtown 24/7 Co-working',
      description: 'All-night productivity space',
      address: 'Colon St, Cebu City',
      opens_at: '00:00:00',
      closes_at: '00:00:00',
      latitude: 10.298,
      longitude: 123.899,
      price_tier: 'premium',
      distance_km: 4.8,
      curated_tags: [
        {
          id: 'wifi_ultrafast',
          label: 'Wi-Fi: Ultra-Fast (100+ Mbps)',
          category: 'wifi',
        },
        { id: 'ac_full', label: 'Air Conditioning', category: 'ac' },
      ],
      custom_tags: ['coffee-bar'],
      review_count: 0,
      avg_overall: null,
    },
  ]

  describe('1. One pane below 1024 px and two from 1024 px', () => {
    it('renders the list and map panes, the map hidden on phones until the toggle shows it', () => {
      const html = renderToStaticMarkup(<DiscoveryShell spaces={sampleSpaces} />)

      // discovery.css stacks the panes below 1024 px and splits them from 1024 px
      expect(html).toContain('class="wq-disc__pane wq-disc__pane--list"')
      expect(html).toContain(
        'class="wq-disc__pane wq-disc__pane--map wq-disc__pane--hidden-mobile"',
      )
      // Below 1024 px the map/list toggle floats at the bottom of the list, without a guest gate banner
      expect(html).toContain('class="wq-mobile-toggle-wrap"')
      expect(html).not.toContain('aria-label="Member features"')
    })

    it('gives a signed-in Seeker the desktop filter panel and the phone filter drawer', () => {
      const html = renderToStaticMarkup(
        <DiscoveryShell spaces={sampleSpaces} initialAuthenticated />,
      )
      expect(html).toContain('data-testid="filter-panel"')
      expect(html).toContain('data-testid="filter-drawer-wrapper"')
      expect(html).not.toContain('aria-label="Member features"')
    })
  })

  describe('2. Mobile Map/List toggle', () => {
    it('keeps both views mounted, and names the toggle', () => {
      const html = renderToStaticMarkup(<DiscoveryShell spaces={sampleSpaces} />)

      expectNamedControl(html, 'mobile-view-toggle')
      expect(tagOf(html, 'mobile-view-toggle')).toContain('aria-label="Show map view"')
      expect(html).toContain('Map view')

      // Both sections exist in the DOM simultaneously so state is never lost on view switch
      expect(html).toContain('aria-label="Study Spaces list"')
      expect(html).toContain('aria-label="Interactive discovery map"')

      // Mode announcement for screen readers
      expect(html).toContain('Showing list view')
    })
  })

  describe('3. Every control is a named button (D-031 sizes are measured in e2e)', () => {
    it('names each search bar control', () => {
      const html = renderToStaticMarkup(
        <SearchBar
          query="USC TC"
          lat={10.354}
          lng={123.9114}
          onSearchChange={() => {}}
          onLocationSelect={() => {}}
          onClearLocation={() => {}}
        />,
      )

      expect(html).toContain('<label for="discovery-search-input" class="sr-only">')
      expect(tagOf(html, 'discovery-search-input')).toContain('type="search"')
      expect(html).toContain('role="search"')
      expectNamedControl(html, 'search-submit-button')
      expectNamedControl(html, 'clear-search-button')
      expectNamedControl(html, 'use-my-location-button')
      expect(tagOf(html, 'use-my-location-button')).toContain('aria-pressed="true"')
      expect(testIdsStartingWith(html, 'campus-chip-')).toEqual([])
    })

    it('names the filter panel trigger and says how many filters are on', () => {
      const html = renderToStaticMarkup(
        <FilterPanel
          filters={{ tags: ['wifi_fast'], price: ['budget'], hours: [], unitType: [] }}
          onToggleTag={() => {}}
          onTogglePrice={() => {}}
          onToggleHours={() => {}}
          onToggleUnitType={() => {}}
          onClearAll={() => {}}
        />,
      )

      expect(html).toContain('aria-controls="desktop-filter-popover"')
      expect(html).toContain('aria-expanded="false"')
      expect(html).toContain('<span>Filters</span>')
      expect(html).toContain('data-testid="active-filter-count"')
    })

    it('names each filter drawer control, every option a toggle button', () => {
      const html = renderToStaticMarkup(
        <FilterDrawer
          filters={{ tags: ['wifi_fast'], price: [], hours: [], unitType: [] }}
          resultCount={1}
          defaultOpen
          onToggleTag={() => {}}
          onTogglePrice={() => {}}
          onToggleHours={() => {}}
          onToggleUnitType={() => {}}
          onClearAll={() => {}}
        />,
      )

      for (const id of [
        'filter-drawer-trigger',
        'mobile-clear-all-filters',
        'filter-drawer-close',
        'drawer-clear-all',
        'drawer-apply-button',
      ]) {
        expectNamedControl(html, id)
      }
      const options = testIdsStartingWith(html, 'drawer-filter-')
      expect(options.length).toBeGreaterThan(0)
      for (const id of options) {
        expectNamedControl(html, id)
        expect(tagOf(html, id)).toMatch(/aria-pressed="(true|false)"/)
      }
      expect(tagOf(html, 'drawer-filter-tag-wifi_fast')).toContain('aria-pressed="true"')
    })
  })

  describe('4. Screen Reader Polite Announcements (aria-live="polite")', () => {
    it('announces space result count changes via aria-live="polite"', () => {
      const html = renderToStaticMarkup(
        <SpaceCardList
          spaces={sampleSpaces}
          activeSpaceId={null}
          hoveredSpaceId={null}
          onSelectSpace={() => {}}
          onHoverSpace={() => {}}
        />,
      )

      expect(html).toContain('aria-live="polite"')
      expect(html).toContain('2 study Spaces found')
    })

    it('announces active filter count in desktop FilterPanel and mobile FilterDrawer', () => {
      const panelHtml = renderToStaticMarkup(
        <FilterPanel
          filters={{
            tags: ['wifi_fast', 'outlets_all'],
            price: [],
            hours: [],
            unitType: [],
          }}
          onToggleTag={() => {}}
          onTogglePrice={() => {}}
          onToggleHours={() => {}}
          onToggleUnitType={() => {}}
          onClearAll={() => {}}
        />,
      )
      expect(panelHtml).toContain('aria-live="polite"')
      expect(panelHtml).toContain('2 active filters applied')

      const drawerHtml = renderToStaticMarkup(
        <FilterDrawer
          filters={{
            tags: ['wifi_fast', 'outlets_all'],
            price: [],
            hours: [],
            unitType: [],
          }}
          resultCount={1}
          onToggleTag={() => {}}
          onTogglePrice={() => {}}
          onToggleHours={() => {}}
          onToggleUnitType={() => {}}
          onClearAll={() => {}}
        />,
      )
      expect(drawerHtml).toContain('aria-live="polite"')
      expect(drawerHtml).toContain('2 active filters applied')
    })
  })

  describe('5. Accessible Empty State (seeker-search-no-results) with One-Click Filter Reset', () => {
    it('renders seeker-search-no-results container with exact copy and 48px reset button', () => {
      const html = renderToStaticMarkup(
        <SpaceCardList
          spaces={[]}
          activeSpaceId={null}
          hoveredSpaceId={null}
          onSelectSpace={() => {}}
          onHoverSpace={() => {}}
          onClearFilters={() => {}}
        />,
      )

      expect(html).toContain('data-testid="seeker-search-no-results"')
      expect(html).toContain('No study spaces found matching your criteria.')
      expect(html).toContain('Try expanding your search area or clearing some filters.')
      expect(html).toContain('Reset all filters')
      expectNamedControl(html, 'reset-all-filters-button')
      expect(html).toContain('aria-live="polite"')
      expect(html).toContain('0 study Spaces found')
      // The list can take focus once the reset button is gone (TSK-08.6)
      expect(tagOf(html, 'space-card-list')).toContain('tabindex="-1"')
    })

    it('renders empty state in DiscoveryShell when query filters out all spaces', () => {
      const noMatchQuery = normalizeDiscoveryQuery({
        q: 'Nonexistent University Campus XYZ',
      })
      const html = renderToStaticMarkup(
        <DiscoveryShell spaces={sampleSpaces} initialQuery={noMatchQuery} />,
      )

      expect(html).toContain('data-testid="seeker-search-no-results"')
      expect(html).toContain('No study spaces found matching your criteria.')
      expect(html).toContain('Reset all filters')
    })
  })
})
