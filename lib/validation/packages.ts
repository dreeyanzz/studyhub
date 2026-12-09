import { z } from 'zod'

export const PACKAGE_CATEGORY_SUGGESTIONS = [
  'Standard Desk',
  'Private Pod',
  'Meeting Room',
  'Shared Table',
] as const

export const spacePackageInputSchema = z.object({
  id: z.string().uuid().optional(),
  category: z
    .string()
    .trim()
    .min(1, 'Category is required (e.g. Standard Desk)')
    .max(40, 'Category must be 40 characters or fewer'),
  name: z
    .string()
    .trim()
    .min(1, 'Package name is required (e.g. Half Day)')
    .max(60, 'Package name must be 60 characters or fewer'),
  duration_minutes: z.coerce
    .number()
    .int('Duration must be a whole number of minutes')
    .min(15, 'Minimum package duration is 15 minutes')
    .max(1440, 'Maximum package duration is 24 hours (1,440 minutes)'),
  price_php: z.coerce
    .number()
    .int('Price must be a whole peso amount')
    .min(0, 'Price cannot be negative')
    .max(100000, 'Price must be ₱100,000 or less'),
  subtitle: z
    .string()
    .trim()
    .max(100, 'Note must be 100 characters or fewer')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  position: z.coerce.number().int().min(0).default(0),
})

export type SpacePackageInput = z.infer<typeof spacePackageInputSchema>

export const overtimeRateSchema = z.coerce
  .number()
  .int('Overtime rate must be a whole peso amount')
  .min(0, 'Overtime rate cannot be negative')
  .max(10000, 'Overtime rate must be ₱10,000/hr or less')

export const openTimeRateSchema = z.coerce
  .number()
  .int('Open-time hourly rate must be a whole peso amount')
  .min(0, 'Open-time hourly rate cannot be negative')
  .max(10000, 'Open-time hourly rate must be ₱10,000/hr or less')

export const saveSpacePackagesSchema = z
  .object({
    spaceId: z.string().uuid('Invalid Space ID'),
    overtimeRatePhp: overtimeRateSchema,
    allowsOpenTime: z.boolean().default(false),
    openTimeRatePhp: openTimeRateSchema.nullable().optional().default(null),
    packages: z
      .array(spacePackageInputSchema)
      .max(20, 'You can configure up to 20 rate packages per Space'),
  })
  .superRefine((data, ctx) => {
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

export type SaveSpacePackagesInput = z.infer<typeof saveSpacePackagesSchema>

export const PRESET_RATE_PACKAGES: Omit<SpacePackageInput, 'id' | 'position'>[] = [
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
    subtitle: '4-hour access, anytime',
  },
  {
    category: 'Standard Desk',
    name: 'Day Pass',
    duration_minutes: 720,
    price_php: 290,
    subtitle: '12-hour access, anytime',
  },
  {
    category: 'Standard Desk',
    name: 'Night Owl',
    duration_minutes: 720,
    price_php: 250,
    subtitle: 'From 7pm to 7am only',
  },
]

export const walkInCheckInSchema = z.object({
  unitId: z.string().uuid('Invalid unit identifier'),
  customerName: z
    .string()
    .trim()
    .min(1, 'Customer name is required')
    .max(80, 'Customer name must be 80 characters or fewer'),
  packageId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || z.string().uuid().safeParse(v).success, {
      message: 'Invalid package selection',
    }),
  notes: z
    .string()
    .trim()
    .max(160, 'Desk note must be 160 characters or fewer')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
})

export type WalkInCheckInInput = z.infer<typeof walkInCheckInSchema>

export const walkInCheckOutSchema = z.object({
  sessionId: z.string().uuid('Invalid walk-in session identifier'),
})

export type WalkInCheckOutInput = z.infer<typeof walkInCheckOutSchema>
