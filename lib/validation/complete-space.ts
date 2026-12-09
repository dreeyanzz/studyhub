import { z } from 'zod'

import { DEFAULT_OVERTIME_RATE_PHP } from '@/lib/packages/overtime'
import {
  openTimeRateSchema,
  overtimeRateSchema,
  spacePackageInputSchema,
} from '@/lib/validation/packages'
import { MAX_GRID_COLS, MAX_GRID_ROWS, unitsOverlap } from '@/lib/seat-map/grid'
import {
  colSpanSchema,
  gridColSchema,
  gridRowSchema,
  unitCapacitySchema,
  unitLabelSchema,
  unitTypeSchema,
  zoneNameSchema,
} from '@/lib/validation/seat-map'
import { spaceSchema } from '@/lib/validation/space'
import { photoFileMetadataSchema } from '@/lib/validation/space-photos'
import { spaceTagsSchema } from '@/lib/validation/tags'

export const wizardZoneSchema = z.object({
  tempId: z.string().min(1, 'Zone identifier is required').max(64),
  name: zoneNameSchema,
})

export const wizardUnitSchema = z
  .object({
    tempId: z.string().min(1, 'Unit identifier is required').max(64),
    zoneTempId: z.string().min(1, 'Unit zone is required').max(64),
    unitType: unitTypeSchema,
    label: unitLabelSchema,
    capacity: z.union([z.null(), z.undefined(), unitCapacitySchema]),
    row: gridRowSchema,
    col: gridColSchema,
    colSpan: colSpanSchema.default(1),
  })
  .superRefine((unit, ctx) => {
    if (unit.col + unit.colSpan > MAX_GRID_COLS) {
      ctx.addIssue({
        code: 'custom',
        path: ['colSpan'],
        message: `Unit exceeds ${MAX_GRID_COLS}-column row limit`,
      })
    }
    if (unit.row >= MAX_GRID_ROWS) {
      ctx.addIssue({
        code: 'custom',
        path: ['row'],
        message: `Row must be between 1 and ${MAX_GRID_ROWS}`,
      })
    }
    if (
      unit.unitType === 'room' &&
      (unit.capacity === undefined || unit.capacity === null)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['capacity'],
        message: 'Room capacity is required for whole rooms',
      })
    }
    if (unit.unitType !== 'room' && unit.colSpan !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['colSpan'],
        message: 'Only whole rooms can span multiple columns',
      })
    }
  })

/**
 * Atomic 5-step Host Create Space payload (STORY-17): guarantees Seat Map (>= 1 unit),
 * Photos (>= 1 file, max 5), and Tags (>= 1 curated or custom tag) are validated together
 * before a pending Space reaches Administrators.
 */
export const completeSpaceWizardSchema = z
  .object({
    space: spaceSchema,
    zones: z
      .array(wizardZoneSchema)
      .min(1, 'Add at least 1 seat map zone before submitting')
      .max(20),
    units: z
      .array(wizardUnitSchema)
      .min(1, 'Place at least 1 seat, standing desk, or room on the seat map')
      .max(200),
    curatedTagIds: spaceTagsSchema.shape.curatedTagIds,
    customTagNames: spaceTagsSchema.shape.customTagNames,
    files: z
      .array(photoFileMetadataSchema)
      .min(1, 'Upload at least 1 photo of your Space before submitting')
      .max(5, 'Upload up to 5 photos while creating your Space'),
    overtimeRatePhp: overtimeRateSchema.default(DEFAULT_OVERTIME_RATE_PHP),
    allowsOpenTime: z.boolean().default(false),
    openTimeRatePhp: openTimeRateSchema.nullable().optional().default(null),
    packages: z
      .array(spacePackageInputSchema)
      .max(20, 'You can configure up to 20 rate packages per Space')
      .default([]),
  })
  .superRefine((data, ctx) => {
    const zoneIds = new Set(data.zones.map((z) => z.tempId))
    const seenLabels = new Set<string>()

    for (let i = 0; i < data.units.length; i++) {
      const unit = data.units[i]
      if (!unit) continue
      if (!zoneIds.has(unit.zoneTempId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['units', i, 'zoneTempId'],
          message: 'Unit references a missing zone',
        })
      }

      const normLabel = unit.label.trim().toLowerCase()
      if (seenLabels.has(normLabel)) {
        ctx.addIssue({
          code: 'custom',
          path: ['units', i, 'label'],
          message: `Duplicate unit label "${unit.label}". Labels must be unique across your Space.`,
        })
      }
      seenLabels.add(normLabel)

      for (let j = i + 1; j < data.units.length; j++) {
        const other = data.units[j]
        if (!other) continue
        if (
          unit.zoneTempId === other.zoneTempId &&
          unitsOverlap(
            { row: unit.row, col: unit.col, colSpan: unit.colSpan },
            { row: other.row, col: other.col, colSpan: other.colSpan },
          )
        ) {
          ctx.addIssue({
            code: 'custom',
            path: ['units', j],
            message: `Unit "${other.label}" overlaps with "${unit.label}"`,
          })
        }
      }
    }

    if (data.curatedTagIds.length + data.customTagNames.length < 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['curatedTagIds'],
        message: 'Select at least 1 curated amenity tag or add a custom tag',
      })
    }

    if (
      data.allowsOpenTime &&
      (data.openTimeRatePhp === null || data.openTimeRatePhp === undefined)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['openTimeRatePhp'],
        message: 'Set an hourly rate (₱ / hr) when Open-time seating is enabled',
      })
    }
  })

export type CompleteSpaceWizardInput = z.infer<typeof completeSpaceWizardSchema>
export type WizardZoneInput = z.infer<typeof wizardZoneSchema>
export type WizardUnitInput = z.infer<typeof wizardUnitSchema>
