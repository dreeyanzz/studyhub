import { describe, expect, it } from 'vitest'

import {
  overtimeRateSchema,
  PRESET_RATE_PACKAGES,
  saveSpacePackagesSchema,
  spacePackageInputSchema,
  walkInCheckInSchema,
  walkInCheckOutSchema,
} from './packages'

describe('space packages validation (STORY-17)', () => {
  it('accepts valid rate package inputs and normalizes blank subtitles to null', () => {
    const parsed = spacePackageInputSchema.safeParse({
      category: '  Standard Desk ',
      name: '  Half Day  ',
      duration_minutes: '240',
      price_php: '180',
      subtitle: '   ',
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.category).toBe('Standard Desk')
      expect(parsed.data.name).toBe('Half Day')
      expect(parsed.data.duration_minutes).toBe(240)
      expect(parsed.data.price_php).toBe(180)
      expect(parsed.data.subtitle).toBeNull()
    }
  })

  it('rejects out-of-range durations, negative prices, and excessive overtime rates', () => {
    expect(
      spacePackageInputSchema.safeParse({
        category: 'Desk',
        name: 'Quick',
        duration_minutes: 5,
        price_php: 20,
      }).success,
    ).toBe(false)

    expect(
      spacePackageInputSchema.safeParse({
        category: 'Desk',
        name: 'Bad',
        duration_minutes: 60,
        price_php: -10,
      }).success,
    ).toBe(false)

    expect(overtimeRateSchema.safeParse(-1).success).toBe(false)
    expect(overtimeRateSchema.safeParse(15000).success).toBe(false)
    expect(overtimeRateSchema.safeParse(50).success).toBe(true)
  })

  it('validates saveSpacePackagesSchema with preset packages and opt-in open-time', () => {
    const res = saveSpacePackagesSchema.safeParse({
      spaceId: 'e0000000-0000-4000-8000-000000000001',
      overtimeRatePhp: 50,
      packages: PRESET_RATE_PACKAGES.map((p, idx) => ({ ...p, position: idx })),
    })
    expect(res.success).toBe(true)
    if (res.success) {
      expect(res.data.allowsOpenTime).toBe(false)
      expect(res.data.openTimeRatePhp).toBeNull()
    }

    const withOpenTime = saveSpacePackagesSchema.safeParse({
      spaceId: 'e0000000-0000-4000-8000-000000000001',
      overtimeRatePhp: 50,
      allowsOpenTime: true,
      openTimeRatePhp: 60,
      packages: [],
    })
    expect(withOpenTime.success).toBe(true)

    const missingOpenTimeRate = saveSpacePackagesSchema.safeParse({
      spaceId: 'e0000000-0000-4000-8000-000000000001',
      overtimeRatePhp: 50,
      allowsOpenTime: true,
      openTimeRatePhp: null,
      packages: [],
    })
    expect(missingOpenTimeRate.success).toBe(false)
  })

  it('validates walk-in check-in and check-out payloads', () => {
    const valid = walkInCheckInSchema.safeParse({
      unitId: 'e0000000-0000-4000-8000-000000000001',
      customerName: '  Juan Dela Cruz  ',
      packageId: 'e0000000-0000-4000-8000-000000000002',
      notes: 'Student ID at desk',
    })
    expect(valid.success).toBe(true)
    if (valid.success) {
      expect(valid.data.customerName).toBe('Juan Dela Cruz')
      expect(valid.data.packageId).toBe('e0000000-0000-4000-8000-000000000002')
      expect(valid.data.notes).toBe('Student ID at desk')
    }

    const openTime = walkInCheckInSchema.safeParse({
      unitId: 'e0000000-0000-4000-8000-000000000001',
      customerName: 'Maria Clara',
      packageId: '',
      notes: '   ',
    })
    expect(openTime.success).toBe(true)
    if (openTime.success) {
      expect(openTime.data.packageId).toBeNull()
      expect(openTime.data.notes).toBeNull()
    }

    expect(
      walkInCheckInSchema.safeParse({
        unitId: 'e0000000-0000-4000-8000-000000000001',
        customerName: '   ',
      }).success,
    ).toBe(false)
    expect(walkInCheckOutSchema.safeParse({ sessionId: 'bad' }).success).toBe(false)
  })
})
