import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SpaceList, type SpaceListItem } from './space-list'

const BASE_SPACE: Omit<SpaceListItem, 'id' | 'name' | 'status' | 'status_reason'> = {
  description: 'Calm study hall with natural light.',
  address: '101 Session Rd, Cebu City',
  opens_at: '08:00:00',
  closes_at: '20:00:00',
  updated_at: '2026-11-28T10:00:00.000Z',
}

describe('SpaceList strict status segregation (STORY-17)', () => {
  it('separates Verified, Pending Verification, and Rejected/Taken-down Spaces into distinct sections', () => {
    const spaces: SpaceListItem[] = [
      {
        ...BASE_SPACE,
        id: 'sp-ver',
        name: 'Emerald Live Hub',
        status: 'verified',
        status_reason: null,
      },
      {
        ...BASE_SPACE,
        id: 'sp-pen',
        name: 'Brass Pending Hall',
        status: 'pending',
        status_reason: null,
      },
      {
        ...BASE_SPACE,
        id: 'sp-rej',
        name: 'Crimson Review Hub',
        status: 'rejected',
        status_reason: 'Update entrance photo.',
      },
    ]

    const html = renderToStaticMarkup(
      <SpaceList
        spaces={spaces}
        canCreate
        setupBySpaceId={{
          'sp-ver': { hasUnits: true, hasPhotos: true, hasTags: true },
          'sp-pen': { hasUnits: true, hasPhotos: true, hasTags: true },
          'sp-rej': { hasUnits: true, hasPhotos: true, hasTags: true },
        }}
        analyticsBySpaceId={{
          'sp-ver': {
            spaceId: 'sp-ver',
            spaceName: 'Emerald Live Hub',
            status: 'verified',
            totalUnits: 10,
            availableUnits: 6,
            occupiedUnits: 3,
            reservedUnits: 1,
            pendingPaymentUnits: 0,
            activeHoldsCount: 4,
            utilizationPercent: 40,
            reviewCount: 2,
            averageRating: 4.5,
          },
        }}
      />,
    )

    expect(html).toContain('Verified Spaces (Live on Map)')
    expect(html).toContain('Pending Verification Queue')
    expect(html).toContain('Needs Action (Rejected or Taken Down)')

    const verifiedSectionIdx = html.indexOf('verified-spaces-section-heading')
    const pendingSectionIdx = html.indexOf('pending-spaces-section-heading')
    const attentionSectionIdx = html.indexOf('attention-spaces-section-heading')

    expect(verifiedSectionIdx).toBeGreaterThan(-1)
    expect(pendingSectionIdx).toBeGreaterThan(verifiedSectionIdx)
    expect(attentionSectionIdx).toBeGreaterThan(pendingSectionIdx)

    // Each hub sits cleanly inside its corresponding segregated band
    expect(html.indexOf('Emerald Live Hub')).toBeGreaterThan(verifiedSectionIdx)
    expect(html.indexOf('Emerald Live Hub')).toBeLessThan(pendingSectionIdx)

    expect(html.indexOf('Brass Pending Hall')).toBeGreaterThan(pendingSectionIdx)
    expect(html.indexOf('Brass Pending Hall')).toBeLessThan(attentionSectionIdx)

    expect(html.indexOf('Crimson Review Hub')).toBeGreaterThan(attentionSectionIdx)
    expect(html).toContain('Live Hub Occupancy')
    expect(html).toContain('6 of 10 open (40% used)')
  })
})
