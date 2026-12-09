'use server'

// Server Action for the Host's occupancy controls (STORY-12 design §2 and §3, D-010).
// An action can be called directly, so it checks its own input and session.
// public.set_unit_state is the security boundary: it refuses anyone but the Space's
// Host (N13).
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { mapRefusalError } from '@/lib/occupancy/override'
import { createClient } from '@/lib/supabase/server'
import { setUnitStateSchema, type SetUnitStateInput } from '@/lib/validation/occupancy'
import {
  walkInCheckInSchema,
  walkInCheckOutSchema,
  type WalkInCheckInInput,
} from '@/lib/validation/packages'
import { spaceIdSchema } from '@/lib/validation/space'

export type SetUnitStateResult =
  | { success: true }
  | {
      success: false
      // One of design §3's messages, never a Supabase error.
      error: string
      // N14 and N21: the hold the Host saw has changed, so the UI offers a refresh.
      canRefresh: boolean
    }

export async function setUnitStateAction(
  spaceId: string,
  input: SetUnitStateInput,
): Promise<SetUnitStateResult> {
  const space = spaceIdSchema.safeParse(spaceId)
  if (!space.success) {
    // spaceIdSchema's one message, "We could not find that Space."
    const error = z.flattenError(space.error).formErrors.join(' ')
    return { success: false, error, canRefresh: false }
  }
  const parsed = setUnitStateSchema.safeParse(input)
  if (!parsed.success) {
    const error = parsed.error.issues[0]?.message ?? 'Invalid unit state input.'
    return { success: false, error, canRefresh: false }
  }

  const occupancyPath = `/host/spaces/${space.data}/occupancy`
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?returnUrl=${encodeURIComponent(occupancyPath)}`)

  // [H5] Enforce Verified status for live seat-state toggles before hitting RPC
  if (typeof supabase.from === 'function') {
    const { data: spaceRow } = await supabase
      .from('spaces')
      .select('status')
      .eq('id', space.data)
      .eq('host_id', user.id)
      .maybeSingle()
    if (spaceRow && spaceRow.status !== 'verified') {
      return {
        success: false,
        error:
          'Live occupancy controls unlock once an Administrator verifies this Space.',
        canRefresh: false,
      }
    }
  }

  const { unitId, state, expectedReservationId, expectedReservationStatus } = parsed.data
  const { error } = await supabase.rpc('set_unit_state', {
    p_unit_id: unitId,
    p_state: state,
    p_expected_reservation_id: expectedReservationId ?? undefined,
    p_expected_reservation_status: expectedReservationStatus ?? undefined,
  })
  if (error) {
    // Design §2: refusals are told apart by code and hint, never by message text.
    const holdMoved =
      error.code === 'P0001' &&
      (error.hint === 'hold_not_named' || error.hint === 'hold_changed')
    return {
      success: false,
      error: mapRefusalError(error.code, error.hint),
      canRefresh: holdMoved,
    }
  }

  revalidatePath(occupancyPath)
  return { success: true }
}

export type WalkInCheckInResult =
  | {
      success: true
      customerName: string
      unitLabel: string
    }
  | {
      success: false
      error: string
      canRefresh: boolean
    }

/**
 * Checks in a walk-in customer at the front desk: marks the unit Occupied and
 * starts their appointed stay & overtime timer atomically.
 */
export async function checkInWalkInAction(
  spaceId: string,
  input: WalkInCheckInInput,
): Promise<WalkInCheckInResult> {
  const space = spaceIdSchema.safeParse(spaceId)
  if (!space.success) {
    return { success: false, error: 'We could not find that Space.', canRefresh: false }
  }

  const parsed = walkInCheckInSchema.safeParse(input)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Please check the walk-in details.',
      canRefresh: false,
    }
  }

  const occupancyPath = `/host/spaces/${space.data}/occupancy`
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?returnUrl=${encodeURIComponent(occupancyPath)}`)

  // [H5] Enforce Verified status for walk-in check-ins
  if (typeof supabase.from === 'function') {
    const { data: spaceRow } = await supabase
      .from('spaces')
      .select('status')
      .eq('id', space.data)
      .eq('host_id', user.id)
      .maybeSingle()
    if (spaceRow && spaceRow.status !== 'verified') {
      return {
        success: false,
        error: 'Walk-in check-in unlocks once an Administrator verifies this Space.',
        canRefresh: false,
      }
    }
  }

  const { unitId, customerName, packageId, notes } = parsed.data
  const { data, error } = await supabase.rpc('check_in_walk_in', {
    p_unit_id: unitId,
    p_customer_name: customerName,
    p_package_id: packageId ?? undefined,
    p_notes: notes ?? undefined,
  })

  if (error) {
    const hint = error.code === 'P0001' ? error.hint : undefined
    if (hint === 'space_not_verified') {
      return {
        success: false,
        error: 'Walk-in check-in unlocks once an Administrator verifies this Space.',
        canRefresh: false,
      }
    }
    if (hint === 'unit_not_available') {
      return {
        success: false,
        error: 'That unit is no longer available. Refresh to see its latest status.',
        canRefresh: true,
      }
    }
    if (hint === 'invalid_package') {
      return {
        success: false,
        error: 'That rate package is no longer active. Refresh and pick another.',
        canRefresh: true,
      }
    }
    return {
      success: false,
      error: 'We could not check in this walk-in customer. Please try again.',
      canRefresh: false,
    }
  }

  const payload = (data ?? {}) as { customer_name?: string; unit_label?: string }
  revalidatePath(occupancyPath)
  revalidatePath(`/spaces/${space.data}`)
  return {
    success: true,
    customerName: payload.customer_name ?? customerName,
    unitLabel: payload.unit_label ?? 'unit',
  }
}

export interface WalkInCheckOutReceipt {
  sessionId: string
  unitLabel: string
  customerName: string
  elapsedMinutes: number
  packageName: string | null
  packageDurationMinutes: number | null
  packagePricePhp: number
  overtimeMinutes: number
  overtimeFeePhp: number
  openTimeFeePhp: number
}

export type WalkInCheckOutResult =
  | {
      success: true
      receipt: WalkInCheckOutReceipt
    }
  | {
      success: false
      error: string
      canRefresh: boolean
    }

/**
 * Checks out an active walk-in customer at the front desk: computes final
 * overtime minutes & surcharge and atomically releases the unit to Available.
 */
export async function checkOutWalkInAction(
  spaceId: string,
  sessionId: string,
): Promise<WalkInCheckOutResult> {
  const space = spaceIdSchema.safeParse(spaceId)
  if (!space.success) {
    return { success: false, error: 'We could not find that Space.', canRefresh: false }
  }

  const parsed = walkInCheckOutSchema.safeParse({ sessionId })
  if (!parsed.success) {
    return { success: false, error: 'Invalid walk-in session.', canRefresh: false }
  }

  const occupancyPath = `/host/spaces/${space.data}/occupancy`
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/login?returnUrl=${encodeURIComponent(occupancyPath)}`)

  const { data, error } = await supabase.rpc('check_out_walk_in', {
    p_session_id: parsed.data.sessionId,
  })

  if (error) {
    const hint = error.code === 'P0001' ? error.hint : undefined
    if (hint === 'session_ended') {
      return {
        success: false,
        error: 'This walk-in session was already checked out. Refresh to sync.',
        canRefresh: true,
      }
    }
    return {
      success: false,
      error: 'We could not complete the walk-in check-out. Please try again.',
      canRefresh: false,
    }
  }

  const raw = (data ?? {}) as {
    session_id?: string
    unit_label?: string
    customer_name?: string
    elapsed_minutes?: number
    package_name?: string | null
    package_duration_minutes?: number | null
    package_price_php?: number
    overtime_minutes?: number
    overtime_fee_php?: number
    open_time_fee_php?: number
  }

  revalidatePath(occupancyPath)
  revalidatePath(`/spaces/${space.data}`)

  return {
    success: true,
    receipt: {
      sessionId: raw.session_id ?? parsed.data.sessionId,
      unitLabel: raw.unit_label ?? 'unit',
      customerName: raw.customer_name ?? 'Walk-in customer',
      elapsedMinutes: raw.elapsed_minutes ?? 0,
      packageName: raw.package_name ?? null,
      packageDurationMinutes: raw.package_duration_minutes ?? null,
      packagePricePhp: raw.package_price_php ?? 0,
      overtimeMinutes: raw.overtime_minutes ?? 0,
      overtimeFeePhp: raw.overtime_fee_php ?? 0,
      openTimeFeePhp: raw.open_time_fee_php ?? 0,
    },
  }
}
