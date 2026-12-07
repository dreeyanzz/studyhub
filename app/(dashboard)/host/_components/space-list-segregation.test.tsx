import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SpaceDetailsBody, SpaceList, type SpaceListItem } from './space-list'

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

    expect(html).toContain('All (3)')
    expect(html).toContain('Verified (1)')
    expect(html).toContain('Pending (1)')
    expect(html).toContain('Needs action (1)')

    // All is the default, so a Pending or Needs-action Space is never hidden behind
    // Verified (host-setup-journey: host-space-created-pending, host-sees-rejected).
    expect(html).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*All \(3\)/)
    expect(html).toContain('Emerald Live Hub')
    expect(html).toContain('6/10 open')
    expect(html).toContain('40%')
    expect(html).toContain('Brass Pending Hall')
    expect(html).toContain('Crimson Review Hub')

    // A lone Pending or Needs-action Space is listed too
    const pendingHtml = renderToStaticMarkup(
      <SpaceList spaces={[spaces[1]!]} canCreate />,
    )
    expect(pendingHtml).toContain('Brass Pending Hall')

    const attentionHtml = renderToStaticMarkup(
      <SpaceList spaces={[spaces[2]!]} canCreate />,
    )
    expect(attentionHtml).toContain('Crimson Review Hub')

    const detailsHtml = renderToStaticMarkup(
      <SpaceDetailsBody
        space={spaces[0]!}
        setup={{ hasUnits: true, hasPhotos: true, hasTags: true }}
        metrics={{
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
        }}
      />,
    )
    expect(detailsHtml).toContain('Live Space occupancy')
    expect(detailsHtml).toContain('6 of 10 open (40% used)')
  })
})
