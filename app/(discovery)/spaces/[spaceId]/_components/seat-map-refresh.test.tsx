import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}))

import { AUTO_REFRESH_MS, SeatMapRefresh } from './seat-map-refresh'

describe('SeatMapRefresh (STORY-17)', () => {
  it('renders a named 48px icon button that says how often it refreshes, and a polite live region', () => {
    const html = renderToStaticMarkup(<SeatMapRefresh />)

    expect(html).toContain('class="sp-refresh__btn"')
    expect(html).toContain('aria-label="Refresh availability"')
    expect(html).toContain('title="Refresh availability (updates every 30 seconds)"')
    expect(html).toContain('aria-live="polite"')
  })

  it('uses a 30-second auto-refresh interval', () => {
    expect(AUTO_REFRESH_MS).toBe(30_000)
  })
})
