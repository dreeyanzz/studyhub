'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'
import {
  saveSpacePackagesSchema,
  type SaveSpacePackagesInput,
} from '@/lib/validation/packages'

export type SaveSpacePackagesResult = {
  success: boolean
  formError?: string
}

/**
 * Updates a Space's overtime rate (`spaces.overtime_rate_php`) and replaces its
 * configured `space_packages` menu. Enforced by owner check + RLS.
 * Updating rates & packages does NOT change the Space's Verification status.
 */
export async function saveSpacePackagesAction(
  payload: SaveSpacePackagesInput,
): Promise<SaveSpacePackagesResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost')

  const parsed = saveSpacePackagesSchema.safeParse(payload)
  if (!parsed.success) {
    return {
      success: false,
      formError:
        parsed.error.issues[0]?.message ?? 'Check your rate packages and try again.',
    }
  }

  const { spaceId, overtimeRatePhp, allowsOpenTime, openTimeRatePhp, packages } =
    parsed.data

  // Verify ownership before mutating
  const { data: space, error: spaceReadError } = await supabase
    .from('spaces')
    .select('id')
    .eq('id', spaceId)
    .eq('host_id', user.id)
    .maybeSingle()

  if (spaceReadError || !space) {
    return {
      success: false,
      formError:
        'We could not update this Space. It may no longer exist or you may not have access.',
    }
  }

  // 1. Update overtime rate & opt-in open-time settings on spaces
  const { error: rateError } = await supabase
    .from('spaces')
    .update({
      overtime_rate_php: overtimeRatePhp,
      allows_open_time: allowsOpenTime,
      open_time_rate_php: allowsOpenTime ? (openTimeRatePhp ?? overtimeRatePhp) : null,
    })
    .eq('id', spaceId)
    .eq('host_id', user.id)

  if (rateError) {
    return {
      success: false,
      formError: 'We could not save the overtime rate. Please try again.',
    }
  }

  // 2. Replace space_packages cleanly
  const { error: deleteError } = await supabase
    .from('space_packages')
    .delete()
    .eq('space_id', spaceId)

  if (deleteError) {
    return {
      success: false,
      formError: 'We could not refresh your rate packages. Please try again.',
    }
  }

  if (packages.length > 0) {
    const { error: insertError } = await supabase.from('space_packages').insert(
      packages.map((pkg, index) => ({
        space_id: spaceId,
        category: pkg.category,
        name: pkg.name,
        duration_minutes: pkg.duration_minutes,
        price_php: pkg.price_php,
        subtitle: pkg.subtitle ?? null,
        position: index,
      })),
    )

    if (insertError) {
      return {
        success: false,
        formError:
          'We could not save your rate packages. Please check your entries and try again.',
      }
    }
  }

  revalidatePath(`/host/spaces/${spaceId}/packages`)
  revalidatePath(`/host/spaces/${spaceId}/occupancy`)
  revalidatePath(`/spaces/${spaceId}`)
  revalidatePath('/admin/verification')
  revalidatePath('/admin')

  return { success: true }
}
