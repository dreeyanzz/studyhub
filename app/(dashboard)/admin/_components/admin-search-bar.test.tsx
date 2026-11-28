import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import {
  AdminSearchBar,
  AdminSearchEmptyState,
  matchesSearchQuery,
} from './admin-search-bar'

describe('matchesSearchQuery (#470, #471, #472)', () => {
  it('matches every record when query is empty or whitespace', () => {
    expect(matchesSearchQuery('', ['Kapihan'])).toBe(true)
    expect(matchesSearchQuery('   ', [null, undefined])).toBe(true)
  })

  it('matches case-insensitively across candidate fields and ignores null/undefined', () => {
    expect(matchesSearchQuery('kapihan', [null, 'Kapihan Study Hall', undefined])).toBe(
      true,
    )
    expect(matchesSearchQuery('  CEBU  ', ['Kapihan', 'IT Park, Cebu City'])).toBe(true)
    expect(matchesSearchQuery('missing', ['Kapihan', null])).toBe(false)
  })
})

describe('AdminSearchBar and AdminSearchEmptyState (#470, #471, #472)', () => {
  it('renders a 48 px search input with accessible label and hides Clear when empty', () => {
    const html = renderToStaticMarkup(
      <AdminSearchBar
        value=""
        onChange={vi.fn()}
        label="Search spaces"
        placeholder="Search spaces..."
        resultCount={3}
        totalCount={3}
        itemLabel={{ singular: 'space', plural: 'spaces' }}
        testId="test-search"
      />,
    )

    expect(html).toContain('role="searchbox"')
    expect(html).toContain('aria-label="Search spaces"')
    expect(html).toContain('min-h-12')
    expect(html).not.toContain('data-testid="test-search-clear"')
    expect(html).not.toContain('data-testid="test-search-summary"')
  })

  it('renders a 48 px Clear button and result summary when query is non-empty', () => {
    const html = renderToStaticMarkup(
      <AdminSearchBar
        value="kapihan"
        onChange={vi.fn()}
        label="Search spaces"
        placeholder="Search spaces..."
        resultCount={1}
        totalCount={4}
        itemLabel={{ singular: 'space', plural: 'spaces' }}
        testId="test-search"
      />,
    )

    const clearBtn =
      html.match(/<button\b[^>]*data-testid="test-search-clear"[^>]*>/)?.[0] ?? ''
    expect(clearBtn).toContain('aria-label="Clear search"')
    expect(clearBtn).toContain('min-h-12')
    expect(clearBtn).toContain('min-w-12')
    expect(html).toContain('Showing 1 of 4 spaces for')
    expect(html).toContain('kapihan')
  })

  it('renders AdminSearchEmptyState with title, query, and 48 px reset button', () => {
    const html = renderToStaticMarkup(
      <AdminSearchEmptyState
        title="No matching spaces"
        query="nonexistent"
        onReset={vi.fn()}
        testId="test-empty"
      />,
    )

    expect(html).toContain('No matching spaces')
    expect(html).toContain('nonexistent')
    const resetBtn =
      html.match(
        /<button\b[^>]*data-testid="test-empty-reset"[^>]*>.*?<\/button>/,
      )?.[0] ?? ''
    expect(resetBtn).toContain('Clear search')
    expect(resetBtn).toContain('min-h-12')
    expect(resetBtn).toContain('min-w-12')
  })
})
