import { describe, expect, it } from 'vitest'

import type { AdminPaymentRecordItem } from '@/lib/data/admin'

import { buildAdminPlatformAnalytics } from './admin-analytics'

function makePayment(overrides: Partial<AdminPaymentRecordItem>): AdminPaymentRecordItem {
  return {
    paymentId: 'pay-1',
    paymentStatus: 'paid',
    feeAmount: 50,
    paidAt: '2026-11-28T01:00:00.000Z',
    paymentIntentId: 'pi_test',
    refundId: null,
    refundedAt: null,
    refundedBy: null,
    refundedByFullName: null,
    refundReason: null,
    reservationId: 'res-1',
    reservationStatus: 'completed',
    unitLabel: 'S1',
    checkedInAt: null,
    endedAt: null,
    spaceId: 'sp-1',
    spaceName: 'Kapihan Study Hall',
    seekerFullName: 'Sam Seeker',
    refundable: false,
    ...overrides,
  }
}

describe('buildAdminPlatformAnalytics', () => {
  it('computes host/seeker shares, space status pipeline, payments, and moderation metrics', () => {
    const analytics = buildAdminPlatformAnalytics(
      [
        { role: 'seeker', created_at: '2026-11-26T08:00:00.000Z' },
        { role: 'seeker', created_at: '2026-11-26T10:00:00.000Z' },
        { role: 'seeker', created_at: '2026-11-27T08:00:00.000Z' },
        { role: 'host', created_at: '2026-11-27T09:00:00.000Z' },
        { role: 'admin', created_at: '2026-11-28T02:00:00.000Z' },
      ],
      [
        { status: 'verified', price_tier: 'budget' },
        { status: 'verified', price_tier: 'standard' },
        { status: 'pending', price_tier: 'free' },
        { status: 'rejected', price_tier: 'premium' },
        { status: 'taken_down', price_tier: 'budget' },
      ],
      [
        makePayment({ paymentStatus: 'paid', feeAmount: 100 }),
        makePayment({
          paymentId: 'pay-2',
          paymentStatus: 'forfeited',
          feeAmount: 75,
          refundable: true,
        }),
        makePayment({
          paymentId: 'pay-3',
          paymentStatus: 'refunded',
          feeAmount: 50,
        }),
      ],
      false,
      [
        {
          status: 'visible',
          quietness: 5,
          wifi_reliability: 5,
          cleanliness: 5,
          comfort: 5,
        },
        {
          status: 'visible',
          quietness: 4,
          wifi_reliability: 4,
          cleanliness: 4,
          comfort: 4,
        },
        {
          status: 'hidden',
          quietness: 2,
          wifi_reliability: 2,
          cleanliness: 2,
          comfort: 2,
        },
        {
          status: 'removed',
          quietness: 1,
          wifi_reliability: 1,
          cleanliness: 1,
          comfort: 1,
        },
      ],
      3,
      [
        { host_state: 'available' },
        { host_state: 'available' },
        { host_state: 'reserved' },
        { host_state: 'occupied' },
      ],
      [
        {
          id: 'ev-1',
          space_id: 'sp-1',
          from_status: 'pending',
          to_status: 'verified',
          old_name: 'Old Hall',
          new_name: 'Kapihan Study Hall',
          created_at: '2026-11-28T04:00:00.000Z',
          spaces: { name: 'Kapihan Study Hall' },
          profiles: { full_name: 'Admin Tester' },
        },
      ],
      '2026-11-28T05:00:00.000Z',
    )

    expect(analytics.generatedAt).toBe('2026-11-28T05:00:00.000Z')
    expect(analytics.users).toMatchObject({
      total: 5,
      seekers: 3,
      hosts: 1,
      admins: 1,
      seekerSharePct: 60,
      hostSharePct: 20,
      adminSharePct: 20,
      hostToSeekerRatioLabel: '1 : 3.0',
    })
    expect(analytics.users.recentSignups).toHaveLength(3)

    expect(analytics.spaces).toMatchObject({
      total: 5,
      verified: 2,
      pending: 1,
      rejected: 1,
      takenDown: 1,
      verificationRatePct: 40,
      priceTiers: { free: 0, budget: 1, standard: 1, premium: 0 },
    })

    expect(analytics.inventory).toMatchObject({
      totalUnits: 4,
      availableUnits: 2,
      reservedUnits: 1,
      occupiedUnits: 1,
      utilizationPct: 50,
    })

    expect(analytics.payments).toMatchObject({
      totalRecords: 3,
      paidCount: 1,
      forfeitedCount: 1,
      refundedCount: 1,
      refundableCount: 1,
      grossPesoTotal: 225,
      paidPeso: 100,
      forfeitedPeso: 75,
      refundedPeso: 50,
    })

    expect(analytics.moderation).toMatchObject({
      totalReviews: 4,
      visibleReviews: 2,
      hiddenReviews: 1,
      removedReviews: 1,
      averageRating: 4.5,
      categoryAverages: {
        quietness: 4.5,
        wifiReliability: 4.5,
        cleanliness: 4.5,
        comfort: 4.5,
      },
      openReports: 3,
    })

    expect(analytics.recentEvents).toHaveLength(1)
    expect(analytics.recentEvents[0]).toMatchObject({
      spaceName: 'Kapihan Study Hall',
      fromStatus: 'pending',
      toStatus: 'verified',
      actorName: 'Admin Tester',
    })
  })
})
