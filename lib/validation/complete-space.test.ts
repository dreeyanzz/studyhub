import { describe, expect, it } from 'vitest'

import { completeSpaceWizardSchema } from './complete-space'

function validPayload() {
  return {
    space: {
      name: 'Cebu Quiet Loft',
      description: 'Sunlight-filled quiet study hall',
      address: '14 Ayala Access Rd, Cebu City',
      opensAt: '08:00',
      closesAt: '22:00',
      latitude: 10.3185,
      longitude: 123.9052,
      priceTier: 'standard' as const,
      maxWaitWindowMinutes: 60,
    },
    zones: [{ tempId: 'z-1', name: 'Main Floor' }],
    units: [
      {
        tempId: 'u-1',
        zoneTempId: 'z-1',
        unitType: 'seat' as const,
        label: 'S1',
        capacity: null,
        row: 0,
        col: 0,
        colSpan: 1,
      },
    ],
    curatedTagIds: ['fast-wifi'],
    customTagNames: [],
    files: [{ name: 'loft.jpg', size: 120_000, type: 'image/jpeg' }],
  }
}

describe('completeSpaceWizardSchema', () => {
  it('accepts a complete valid payload with seat map, photos, and tags', () => {
    const parsed = completeSpaceWizardSchema.safeParse(validPayload())
    expect(parsed.success).toBe(true)
  })

  it('rejects submissions without at least 1 seat map unit', () => {
    const payload = validPayload()
    payload.units = []
    const parsed = completeSpaceWizardSchema.safeParse(payload)
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((i) => i.message.includes('Place at least 1 seat')),
      ).toBe(true)
    }
  })

  it('rejects submissions without at least 1 photo', () => {
    const payload = validPayload()
    payload.files = []
    const parsed = completeSpaceWizardSchema.safeParse(payload)
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((i) => i.message.includes('Upload at least 1 photo')),
      ).toBe(true)
    }
  })

  it('rejects submissions without any curated or custom tags', () => {
    const payload = validPayload()
    payload.curatedTagIds = []
    payload.customTagNames = []
    const parsed = completeSpaceWizardSchema.safeParse(payload)
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((i) =>
          i.message.includes('Select at least 1 curated amenity tag'),
        ),
      ).toBe(true)
    }
  })

  it('detects colliding units in the same zone and duplicate unit labels case-insensitively', () => {
    const payload = validPayload()
    payload.units.push({
      tempId: 'u-2',
      zoneTempId: 'z-1',
      unitType: 'seat',
      label: 's1',
      capacity: null,
      row: 0,
      col: 0,
      colSpan: 1,
    })
    const parsed = completeSpaceWizardSchema.safeParse(payload)
    expect(parsed.success).toBe(false)
  })

  it('accepts units placed in extended columns up to the 12-column row limit (H2)', () => {
    const payload = validPayload()
    payload.units.push({
      tempId: 'u-extended',
      zoneTempId: 'z-1',
      unitType: 'seat',
      label: 'S8',
      capacity: null,
      row: 0,
      col: 7,
      colSpan: 1,
    })
    const parsed = completeSpaceWizardSchema.safeParse(payload)
    expect(parsed.success).toBe(true)
  })

  it('rejects a multi-column room that overflows past the 12-column row limit', () => {
    const base = validPayload()
    const payload = {
      ...base,
      units: [
        ...base.units,
        {
          tempId: 'u-overflow',
          zoneTempId: 'z-1',
          unitType: 'room' as const,
          label: 'R1',
          capacity: 4,
          row: 1,
          col: 11,
          colSpan: 2,
        },
      ],
    }
    const parsed = completeSpaceWizardSchema.safeParse(payload)
    expect(parsed.success).toBe(false)
    if (!parsed.success) {
      expect(
        parsed.error.issues.some((i) =>
          i.message.includes('Unit exceeds 12-column row limit'),
        ),
      ).toBe(true)
    }
  })
})
