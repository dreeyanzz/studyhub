import { describe, expect, it } from 'vitest'

import { buildHostPortfolioAnalytics } from './host-analytics'

describe('buildHostPortfolioAnalytics', () => {
  it('returns empty zeroed metrics when a Host has no Spaces', () => {
    const result = buildHostPortfolioAnalytics([], {}, {})
    expect(result).toEqual({
      totalSpaces: 0,
      verifiedSpaces: 0,
      pendingSpaces: 0,
      needsActionSpaces: 0,
      totalUnits: 0,
      availableUnits: 0,
      occupiedUnits: 0,
      reservedUnits: 0,
      pendingPaymentUnits: 0,
      activeHoldsCount: 0,
      overallUtilizationPercent: 0,
      totalReviews: 0,
      averageRating: null,
      bySpaceId: {},
    })
  })

  it('aggregates unit states, utilization %, holds, and visible review ratings across spaces', () => {
    const spaces = [
      { id: 's-1', name: 'Kapihan Study Hall', status: 'verified' as const },
      { id: 's-2', name: 'Quiet Loft', status: 'pending' as const },
      { id: 's-3', name: 'Old Annex', status: 'rejected' as const },
    ]

    const result = buildHostPortfolioAnalytics(
      spaces,
      {
        's-1': [
          { unit_id: 'u-1', seat_state: 'available', reservation_id: null },
          { unit_id: 'u-2', seat_state: 'occupied', reservation_id: 'res-1' },
          { unit_id: 'u-3', seat_state: 'reserved', reservation_id: 'res-2' },
          { unit_id: 'u-4', seat_state: 'pending_payment', reservation_id: 'res-3' },
        ],
        's-2': [
          { unit_id: 'u-5', seat_state: 'available', reservation_id: null },
          { unit_id: 'u-6', seat_state: 'available', reservation_id: null },
        ],
      },
      {
        's-1': [5, 4],
      },
    )

    expect(result.totalSpaces).toBe(3)
    expect(result.verifiedSpaces).toBe(1)
    expect(result.pendingSpaces).toBe(1)
    expect(result.needsActionSpaces).toBe(1)
    expect(result.totalUnits).toBe(6)
    expect(result.availableUnits).toBe(3)
    expect(result.occupiedUnits).toBe(1)
    expect(result.reservedUnits).toBe(1)
    expect(result.pendingPaymentUnits).toBe(1)
    expect(result.activeHoldsCount).toBe(3)
    expect(result.overallUtilizationPercent).toBe(50)
    expect(result.totalReviews).toBe(2)
    expect(result.averageRating).toBe(4.5)

    expect(result.bySpaceId['s-1']).toMatchObject({
      totalUnits: 4,
      utilizationPercent: 75,
      activeHoldsCount: 3,
      reviewCount: 2,
      averageRating: 4.5,
    })
    expect(result.bySpaceId['s-2']).toMatchObject({
      totalUnits: 2,
      availableUnits: 2,
      utilizationPercent: 0,
      averageRating: null,
    })
  })
})
