import type { SupabaseClient } from '@supabase/supabase-js'

import { DEFAULT_OVERTIME_RATE_PHP } from '@/lib/packages/overtime'
import type { Database } from '@/lib/supabase/database.types'
import { spaceIdSchema } from '@/lib/validation/space'

export interface SpacePackage {
  id: string
  space_id: string
  category: string
  name: string
  duration_minutes: number
  price_php: number
  subtitle: string | null
  position: number
}

export interface SpacePackagesOverview {
  overtimeRatePhp: number
  allowsOpenTime: boolean
  openTimeRatePhp: number | null
  packages: SpacePackage[]
}

export interface HostOccupiedSession {
  unitId: string
  reservationId: string | null
  sessionId: string
  source: 'seeker' | 'walk_in'
  customerName: string | null
  notes: string | null
  checkedInAt: string
  packageName: string | null
  packageDurationMinutes: number | null
  packagePricePhp: number | null
  overtimeRatePhp: number
}

/**
 * Reads a Space's configured rate packages and overtime rate.
 * RLS enforces visibility (public for Verified, owner Host, or Admin).
 */
export async function getSpacePackages(
  supabase: SupabaseClient<Database>,
  spaceId: string,
): Promise<SpacePackagesOverview> {
  const parsed = spaceIdSchema.safeParse(spaceId)
  if (!parsed.success) {
    return {
      overtimeRatePhp: DEFAULT_OVERTIME_RATE_PHP,
      allowsOpenTime: false,
      openTimeRatePhp: null,
      packages: [],
    }
  }

  const [spaceResult, packagesResult] = await Promise.all([
    supabase
      .from('spaces')
      .select('overtime_rate_php, allows_open_time, open_time_rate_php')
      .eq('id', parsed.data)
      .maybeSingle(),
    supabase
      .from('space_packages')
      .select(
        'id, space_id, category, name, duration_minutes, price_php, subtitle, position',
      )
      .eq('space_id', parsed.data)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
  ])

  let overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP
  let allowsOpenTime = false
  let openTimeRatePhp: number | null = null

  if (!spaceResult.error && spaceResult.data) {
    overtimeRatePhp = spaceResult.data.overtime_rate_php ?? DEFAULT_OVERTIME_RATE_PHP
    allowsOpenTime = Boolean(spaceResult.data.allows_open_time)
    openTimeRatePhp = spaceResult.data.open_time_rate_php ?? null
  } else if (spaceResult.error) {
    // Graceful pre-migration fallback if open-time columns aren't migrated yet
    const fallbackSpace = await supabase
      .from('spaces')
      .select('overtime_rate_php')
      .eq('id', parsed.data)
      .maybeSingle()
    if (!fallbackSpace.error && fallbackSpace.data) {
      overtimeRatePhp = fallbackSpace.data.overtime_rate_php ?? DEFAULT_OVERTIME_RATE_PHP
    }
  }

  return {
    overtimeRatePhp,
    allowsOpenTime,
    openTimeRatePhp,
    packages: (packagesResult.data ?? []) as SpacePackage[],
  }
}

/**
 * Reads active checked-in (`occupied`) sessions for a Host's Space so the
 * occupancy board can display live package countdowns and overtime alerts.
 */
export async function getHostOccupiedSessions(
  supabase: SupabaseClient<Database>,
  spaceId: string,
): Promise<Record<string, HostOccupiedSession>> {
  const parsed = spaceIdSchema.safeParse(spaceId)
  if (!parsed.success) return {}

  const { data, error } = await supabase.rpc('host_occupied_sessions', {
    p_space_id: parsed.data,
  })

  if (error || !data) return {}

  const map: Record<string, HostOccupiedSession> = {}
  for (const row of data) {
    if (!row.unit_id || !row.checked_in_at) continue
    map[row.unit_id] = {
      unitId: row.unit_id,
      reservationId: row.reservation_id ?? null,
      sessionId: row.session_id,
      source: row.source === 'walk_in' ? 'walk_in' : 'seeker',
      customerName: row.customer_name ?? null,
      notes: row.notes ?? null,
      checkedInAt: row.checked_in_at,
      packageName: row.package_name ?? null,
      packageDurationMinutes: row.package_duration_minutes ?? null,
      packagePricePhp: row.package_price_php ?? null,
      overtimeRatePhp: row.overtime_rate_php ?? DEFAULT_OVERTIME_RATE_PHP,
    }
  }
  return map
}
