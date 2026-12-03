import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AvailabilitySummary } from './availability-summary'
import type { SpaceAvailabilitySummary } from '@/lib/space/availability'

describe('AvailabilitySummary (STORY-11, TSK-11.5, STORY-17)', () => {
  it('draws nothing while any unit is Available: the zone counts live on the seat map (D-051)', () => {
    const summary: SpaceAvailabilitySummary = {
      zones: [
        {
          zoneId: 'z1',
          zoneName: 'Quiet desks',
          totalUnits: 8,
          availableUnits: 0,
          oldestAvailableHostUpdatedAt: null,
        },
        {
          zoneId: 'z2',
          zoneName: 'Meeting rooms',
          totalUnits: 2,
          availableUnits: 1,
          oldestAvailableHostUpdatedAt: '2026-11-11T11:00:00Z',
        },
      ],
      totalUnits: 10,
      availableUnits: 1,
      hasAvailableUnits: true,
    }

    expect(renderToStaticMarkup(<AvailabilitySummary summary={summary} />)).toBe('')
  })

  it('displays empty state alert when all units are occupied across the Space (seeker-profile-no-available-unit)', () => {
    const summary: SpaceAvailabilitySummary = {
      zones: [
        {
          zoneId: 'z1',
          zoneName: 'Quiet desks',
          totalUnits: 8,
          availableUnits: 0,
          oldestAvailableHostUpdatedAt: null,
        },
      ],
      totalUnits: 8,
      availableUnits: 0,
      hasAvailableUnits: false,
    }

    const html = renderToStaticMarkup(<AvailabilitySummary summary={summary} />)

    expect(html).toContain('data-testid="seeker-profile-no-available-unit"')
    expect(html).toContain('role="status"')
    expect(html).toContain('No units available.')
    expect(html).toContain('Check back later or')
    expect(html).toContain('explore other spaces')
    expect(html).toContain('href="/spaces"')
  })
})
