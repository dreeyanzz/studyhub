import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  CURATED_TAG_GROUPS,
  FilterPanel,
  HOURS_FILTER_OPTIONS,
  PRICE_TIER_FILTER_OPTIONS,
  UNIT_TYPE_FILTER_OPTIONS,
  countActiveFilters,
  toggleCategoryTag,
  toggleFilterValue,
} from './filter-panel'

describe('FilterPanel component and helpers (STORY-08, FR-1.2, D-006, D-031)', () => {
  it('renders a closed Filters trigger with a polite count of the active filters', () => {
    const html = renderToStaticMarkup(
      <FilterPanel
        filters={{ tags: [], price: [], hours: [], unitType: [] }}
        onToggleTag={() => {}}
        onTogglePrice={() => {}}
        onToggleHours={() => {}}
        onToggleUnitType={() => {}}
        onClearAll={() => {}}
      />,
    )

    expect(html).toContain('data-testid="filter-panel"')
    expect(html).toContain('aria-label="Curated Space filters"')
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain('0 active filters applied')
    // The options open in a popover on click (STORY-17); e2e/discovery-a11y.spec.ts opens it
    expect(html).toContain('aria-controls="desktop-filter-popover"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('filter-tag-')
    expect(html).not.toContain('clear-all-filters')
  })

  it('shows active filter count badge and Clear all button when filters are selected', () => {
    const html = renderToStaticMarkup(
      <FilterPanel
        filters={{
          tags: ['wifi_fast', 'outlets_all'],
          price: ['budget'],
          hours: ['open_now'],
          unitType: ['seat'],
        }}
        onToggleTag={() => {}}
        onTogglePrice={() => {}}
        onToggleHours={() => {}}
        onToggleUnitType={() => {}}
        onClearAll={() => {}}
      />,
    )

    expect(html).toContain('data-testid="active-filter-count"')
    expect(html).toContain('>5</span>')
    expect(html).toContain('5 active filters applied')
    expect(html).toContain('wq-filter-inline-trigger--active')
  })

  it('offers all 7 curated criteria: Wi-Fi, outlets, noise, cooling, hours, price and unit type', () => {
    expect(CURATED_TAG_GROUPS.map((group) => group.category)).toEqual([
      'wifi',
      'power',
      'noise',
      'ac',
    ])
    for (const group of CURATED_TAG_GROUPS) {
      expect(group.options.length, group.title).toBeGreaterThan(0)
    }
    expect(HOURS_FILTER_OPTIONS.map((option) => option.id)).toEqual([
      'open_now',
      'open_late',
      'open_24h',
    ])
    expect(PRICE_TIER_FILTER_OPTIONS.map((option) => option.id)).toEqual([
      'free',
      'budget',
      'standard',
      'premium',
    ])
    expect(UNIT_TYPE_FILTER_OPTIONS.map((option) => option.id)).toEqual([
      'seat',
      'standing_desk',
      'room',
    ])
  })

  it('computes countActiveFilters and toggleFilterValue accurately', () => {
    expect(
      countActiveFilters({
        tags: ['wifi_fast'],
        price: ['free', 'budget'],
        hours: [],
        unitType: ['room'],
      }),
    ).toBe(4)

    expect(toggleFilterValue(['wifi_fast'], 'outlets_all')).toEqual([
      'wifi_fast',
      'outlets_all',
    ])
    expect(toggleFilterValue(['wifi_fast', 'outlets_all'], 'wifi_fast')).toEqual([
      'outlets_all',
    ])

    // Single-select within mutually exclusive amenity groups (ac, noise, power, wifi)
    expect(toggleCategoryTag(['ac_full', 'wifi_fast'], 'ac_natural')).toEqual([
      'wifi_fast',
      'ac_natural',
    ])
    expect(toggleCategoryTag(['ac_full', 'wifi_fast'], 'ac_full')).toEqual(['wifi_fast'])
  })
})
