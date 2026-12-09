import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SpaceRateCard } from './space-rate-card'

describe('SpaceRateCard', () => {
  it('groups packages by category and displays overtime policy', () => {
    const html = renderToStaticMarkup(
      <SpaceRateCard
        overtimeRatePhp={60}
        packages={[
          {
            category: 'Standard Desk',
            name: 'Hourly',
            duration_minutes: 60,
            price_php: 50,
            subtitle: '1-hour access, anytime',
          },
          {
            category: 'Standard Desk',
            name: 'Half Day',
            duration_minutes: 240,
            price_php: 180,
            subtitle: null,
          },
          {
            category: 'Private Pod',
            name: 'Focus Pod',
            duration_minutes: 120,
            price_php: 220,
            subtitle: 'Sound-dampened booth',
          },
        ]}
      />,
    )

    expect(html).toContain('Standard Desk')
    expect(html).toContain('Private Pod')
    expect(html).toContain('Hourly')
    expect(html).toContain('Half Day')
    expect(html).toContain('Focus Pod')
    expect(html).toContain('₱180')
    expect(html).toContain('4 hrs')
    expect(html).toContain('Overtime ₱60/hr')
    expect(html).toContain('Time Limit &amp; Overtime Policy')
    expect(html).not.toContain('Open-time seating')
  })

  it('shows rates-not-published fallback without open-time when allowsOpenTime is false', () => {
    const html = renderToStaticMarkup(
      <SpaceRateCard packages={[]} overtimeRatePhp={50} allowsOpenTime={false} />,
    )
    expect(html).toContain('Rates not published yet')
    expect(html).not.toContain('Open-time seating')
  })

  it('shows opt-in open-time seating with Host hourly rate when allowsOpenTime is true', () => {
    const html = renderToStaticMarkup(
      <SpaceRateCard
        packages={[]}
        overtimeRatePhp={50}
        allowsOpenTime={true}
        openTimeRatePhp={65}
      />,
    )
    expect(html).toContain('Open-time seating')
    expect(html).toContain('₱65')
    expect(html).toContain('/hr')
    expect(html).toContain('Pay-as-you-stay')
  })
})
