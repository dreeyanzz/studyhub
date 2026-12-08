'use server'

// Server Actions for the Host portal: create, update, delete and resubmit a Space
// (STORY-05 design §2.5 and §2.6, STORY-20 design §3, D-010). An action can be called directly, so each one checks
// the session and the input itself. proxy.ts only routes, and RLS stays the security
// boundary (D-007).
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { createClient } from '@/lib/supabase/server'
import {
  completeSpaceWizardSchema,
  type CompleteSpaceWizardInput,
} from '@/lib/validation/complete-space'
import {
  spaceIdSchema,
  spaceSchema,
  type SpaceField,
  type SpaceInput,
} from '@/lib/validation/space'
import type { ALLOWED_PHOTO_MIME_TYPES } from '@/lib/validation/space-photos'
import { resubmitSpaceSchema } from '@/lib/validation/verification'

export type SpaceFormValues = Partial<Record<SpaceField, string>>

export type SpaceFormState = {
  fieldErrors?: Partial<Record<SpaceField, string[]>>
  formError?: string
  // What the Host typed, so a failed save keeps it. Never an id, a status or a
  // Supabase error.
  values?: SpaceFormValues
}

export type DeleteSpaceState = {
  formError?: string
}

const spaceFields: SpaceField[] = [
  'name',
  'description',
  'address',
  'opensAt',
  'closesAt',
  'maxWaitWindowMinutes',
  'latitude',
  'longitude',
  'priceTier',
]

function formValues(formData: FormData): SpaceFormValues {
  return Object.fromEntries(
    spaceFields.map((field) => [field, String(formData.get(field) ?? '')]),
  )
}

// Exactly the Host-editable columns. id, host_id, status and the timestamps are
// never sent: the database fills them in, and its column grants refuse them anyway.
// An empty pin is stored as null, so clearing both coordinates removes it
// (STORY-08 design §2).
function spaceColumns(space: SpaceInput) {
  return {
    name: space.name,
    description: space.description || null,
    address: space.address,
    opens_at: space.opensAt,
    closes_at: space.closesAt,
    max_wait_window: `${space.maxWaitWindowMinutes} minutes`,
    latitude: space.latitude ?? null,
    longitude: space.longitude ?? null,
    price_tier: space.priceTier,
  }
}

async function signedInClient() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost')
  return { supabase, user }
}

export async function createSpace(
  _state: SpaceFormState,
  formData: FormData,
): Promise<SpaceFormState> {
  const { supabase } = await signedInClient()
  const values = formValues(formData)
  const parsed = spaceSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values }
  }

  // The insert policy also requires the caller to be a Host (STORY-01).
  const { error } = await supabase.from('spaces').insert(spaceColumns(parsed.data))
  if (error) {
    return { formError: 'We could not create this Space. Please try again.', values }
  }

  revalidatePath('/host')
  revalidatePath('/host/spaces')
  redirect('/host/spaces?notice=created')
}

export async function updateSpace(
  _state: SpaceFormState,
  formData: FormData,
): Promise<SpaceFormState> {
  const { supabase, user } = await signedInClient()
  const values = formValues(formData)
  const spaceId = spaceIdSchema.safeParse(formData.get('spaceId'))
  if (!spaceId.success) {
    // spaceIdSchema's one generic message, "We could not find that Space." (§2.4)
    return { formError: z.flattenError(spaceId.error).formErrors.join(' '), values }
  }
  const parsed = spaceSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values }
  }

  // The status before the save, so the page can say when the save sent a Verified
  // Space back to Pending (V6, STORY-20 design §3). The trigger
  // reverify_on_identity_edit makes that move; this read only notices it. A Space
  // that is gone or another Host's reads as nothing, and the update below then
  // refuses it with the usual message.
  const { data: before } = await supabase
    .from('spaces')
    .select('status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()

  // Scoped to the caller's own Space here as well as by RLS. Asking for the id back
  // tells one updated row from none, and "none" gets the same message whether the
  // Space is gone or belongs to another Host (STORY-05 design §1.3).
  const { data: updated, error } = await supabase
    .from('spaces')
    .update(spaceColumns(parsed.data))
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .select('id, status')
    .maybeSingle()
  if (error || !updated) {
    if (error?.code === 'P0001' && error?.hint === 'hours_cut_hold') {
      return {
        formError: "A Seeker's hold runs past these hours. Change them after it ends.",
        values,
      }
    }
    return {
      formError:
        'We could not save this Space. It may no longer exist or you may not have access.',
      values,
    }
  }

  revalidatePath('/host')
  revalidatePath('/host/spaces')
  revalidatePath('/spaces')
  revalidatePath(`/spaces/${spaceId.data}`)
  // A name, address or map pin change can move the Space between /admin's lists
  // (V6), and any edit changes the details an Administrator reads there.
  revalidatePath('/admin/verification')
  revalidatePath('/admin')
  const reverified = before?.status === 'verified' && updated.status === 'pending'
  redirect(reverified ? '/host/spaces?notice=reverify' : '/host/spaces?notice=updated')
}

export type ResubmitSpaceState = {
  formError?: string
}

// Every refusal reads the same (design §3): a Space that is no longer Rejected or
// Taken down (not_resubmittable), one that isn't the caller's (42501), or anything
// else. Refreshing shows the Space's real status.
const resubmitFailed = 'We could not resubmit this Space. Refresh the page and try again.'

/**
 * V8 (D-084): the Host sends a Rejected or Taken down Space back to Pending
 * verification. public.resubmit_space makes every check (N4, N11) and keeps the last
 * reason, so /admin shows it beside "Resubmitted".
 */
export async function resubmitSpaceAction(
  _state: ResubmitSpaceState,
  formData: FormData,
): Promise<ResubmitSpaceState> {
  const { supabase } = await signedInClient()
  const parsed = resubmitSpaceSchema.safeParse({ spaceId: formData.get('spaceId') })
  if (!parsed.success) return { formError: resubmitFailed }

  const { error } = await supabase.rpc('resubmit_space', {
    p_space_id: parsed.data.spaceId,
  })
  if (error) return { formError: resubmitFailed }

  revalidatePath('/host')
  revalidatePath('/host/spaces')
  revalidatePath('/admin/verification')
  revalidatePath('/admin')
  redirect('/host/spaces?notice=resubmitted')
}

// Every failed delete says the same, whatever the cause: a Space that is gone, one
// that belongs to another Host, or a photo that would not go (STORY-05 design §1.4,
// D-063).
const deleteFailed =
  'We could not delete this Space. It may no longer exist or you may not have access.'

// Refusal N17: a Space with an active hold cannot be deleted (STORY-09 design §3, D-052).
const deleteHeldError =
  'A unit here has an active hold. End it from the occupancy view, or wait for it to end.'

export async function deleteSpace(
  _state: DeleteSpaceState,
  formData: FormData,
): Promise<DeleteSpaceState> {
  const { supabase, user } = await signedInClient()
  const spaceId = spaceIdSchema.safeParse(formData.get('spaceId'))
  if (!spaceId.success) {
    return { formError: z.flattenError(spaceId.error).formErrors.join(' ') }
  }

  // Only the Space's own Host gets as far as its photos.
  const { data: space, error: readError } = await supabase
    .from('spaces')
    .select('id')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (readError || !space) return { formError: deleteFailed }

  // Check for active holds before touching photos (D-052, D-063, STORY-09 design §3).
  // unit_states records lapses first, and exposes reservation_id strictly to the Space's Host (N25, D-057).
  const { data: states, error: statesError } = await supabase.rpc('unit_states', {
    p_space_id: spaceId.data,
  })
  if (statesError) return { formError: deleteFailed }
  if (states && states.some((u) => Boolean(u.reservation_id))) {
    return { formError: deleteHeldError }
  }

  // The photos and profile picture go first (D-063): once the row is gone, no storage
  // policy matches them, and both buckets are public. If one won't go, the Space stays.
  // Files sit one folder deep (each bucket's insert policy), so listing the folder finds
  // them all. A listing returns at most 100 names, so this repeats until empty.
  for (const bucketName of ['space-photos', 'space-avatars'] as const) {
    const bucket = supabase.storage.from(bucketName)
    while (true) {
      const { data: files, error: listError } = await bucket.list(spaceId.data, {
        limit: 100,
      })
      if (listError) return { formError: deleteFailed }
      if (files.length === 0) break

      const paths = files.map((file) => `${spaceId.data}/${file.name}`)
      const { data: removed, error: removeError } = await bucket.remove(paths)
      if (removeError || removed.length !== paths.length) {
        return { formError: deleteFailed }
      }
    }
  }

  // Same scoping and zero-row rule as updateSpace (STORY-05 design §1.4).
  const { data: deleted, error } = await supabase
    .from('spaces')
    .delete()
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .select('id')
    .maybeSingle()
  if (error || !deleted) {
    if (error?.code === 'P0001' && error?.hint === 'unit_held') {
      return { formError: deleteHeldError }
    }
    return { formError: deleteFailed }
  }

  revalidatePath('/host')
  revalidatePath('/host/spaces')
  revalidatePath('/spaces')
  revalidatePath(`/spaces/${spaceId.data}`)
  redirect('/host/spaces?notice=deleted')
}

export interface WizardSignedUploadInfo {
  fileName: string
  path: string
  signedUrl: string
  token: string
}

export type CompleteSpaceWizardActionResult = {
  success?: boolean
  formError?: string
  data?: {
    spaceId: string
    uploads: WizardSignedUploadInfo[]
  }
}

const WIZARD_PHOTO_EXTENSIONS: Record<(typeof ALLOWED_PHOTO_MIME_TYPES)[number], string> =
  {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }

async function cleanupSpaceFolderAndRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  spaceId: string,
  hostId: string,
) {
  for (const bucketName of ['space-photos', 'space-avatars'] as const) {
    const bucket = supabase.storage.from(bucketName)
    const { data: listed } = await bucket.list(spaceId, { limit: 100 })
    if (listed && listed.length > 0) {
      await bucket.remove(listed.map((file) => `${spaceId}/${file.name}`))
    }
  }
  await supabase
    .from('spaces')
    .delete()
    .eq('id', spaceId)
    .eq('host_id', hostId)
    .eq('status', 'pending')
}

/**
 * Step 1 of atomic Create Space submission (STORY-17):
 * Validates Space details, Seat Map (>= 1 unit), Tags (>= 1 tag), and Photos (>= 1 photo),
 * inserts the pending Space with its Zones, Units, and Tags, and generates signed Storage
 * upload URLs. Rolls back the Space row if any insert or URL preparation fails so
 * incomplete Spaces never enter the Administrator verification queue.
 */
export async function prepareCompleteSpaceAction(
  payload: CompleteSpaceWizardInput,
): Promise<CompleteSpaceWizardActionResult> {
  const parsed = completeSpaceWizardSchema.safeParse(payload)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message
    return {
      success: false,
      formError: firstIssue ?? 'Complete all required steps before submitting.',
    }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, formError: 'You must be signed in as a Host.' }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile || profile.role !== 'host') {
    return { success: false, formError: 'Only Host accounts can create Spaces.' }
  }

  const {
    space,
    zones,
    units,
    curatedTagIds,
    customTagNames,
    files,
    overtimeRatePhp,
    allowsOpenTime,
    openTimeRatePhp,
    packages,
  } = parsed.data

  // Validate curated tags exist before creating rows.
  const uniqueCuratedIds = [...new Set(curatedTagIds)]
  if (uniqueCuratedIds.length > 0) {
    const { data: catalog, error: catalogError } = await supabase
      .from('curated_tags')
      .select('id')
      .in('id', uniqueCuratedIds)
    if (catalogError || !catalog || catalog.length !== uniqueCuratedIds.length) {
      return {
        success: false,
        formError: 'One or more selected amenity tags are invalid. Please review Step 5.',
      }
    }
  }

  const isMissingPackagesSchemaError = (
    err: { code?: string; message?: string } | null,
  ): boolean => {
    if (!err) return false
    const msg = (err.message ?? '').toLowerCase()
    return (
      err.code === '42703' ||
      err.code === '42P01' ||
      err.code === 'PGRST204' ||
      err.code === 'PGRST205' ||
      msg.includes('overtime_rate_php') ||
      msg.includes('allows_open_time') ||
      msg.includes('open_time_rate_php') ||
      msg.includes('space_packages')
    )
  }

  // 1. Insert the Space row (starts as pending verification by DB default).
  let createdSpace: { id: string } | null = null
  let spaceError: { code?: string; message?: string } | null = null

  const primaryInsert = await supabase
    .from('spaces')
    .insert({
      ...spaceColumns(space),
      overtime_rate_php: overtimeRatePhp,
      allows_open_time: allowsOpenTime,
      open_time_rate_php: allowsOpenTime ? (openTimeRatePhp ?? overtimeRatePhp) : null,
    })
    .select('id')
    .single()

  if (primaryInsert.error && isMissingPackagesSchemaError(primaryInsert.error)) {
    const fallbackInsert = await supabase
      .from('spaces')
      .insert(spaceColumns(space))
      .select('id')
      .single()
    createdSpace = fallbackInsert.data
    spaceError = fallbackInsert.error
  } else {
    createdSpace = primaryInsert.data
    spaceError = primaryInsert.error
  }

  if (spaceError || !createdSpace) {
    return {
      success: false,
      formError:
        'We could not create this Space. Please verify your entries and try again.',
    }
  }

  const spaceId = createdSpace.id

  try {
    // 2. Insert zones and map temporary IDs to Postgres UUIDs.
    const { data: insertedZones, error: zonesError } = await supabase
      .from('zones')
      .insert(
        zones.map((zone, index) => ({
          space_id: spaceId,
          name: zone.name,
          position: index,
        })),
      )
      .select('id, position')
      .order('position', { ascending: true })

    if (zonesError || !insertedZones || insertedZones.length !== zones.length) {
      await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
      return {
        success: false,
        formError: 'Could not save seat map zones. Your draft was not submitted.',
      }
    }

    const zoneIdMap = new Map<string, string>()
    zones.forEach((z, idx) => {
      const dbZone =
        insertedZones.find((row) => row.position === idx) ?? insertedZones[idx]
      if (dbZone) zoneIdMap.set(z.tempId, dbZone.id)
    })

    // 3. Insert seat map units using mapped zone IDs.
    const unitRows = units.map((unit) => {
      const zoneId = zoneIdMap.get(unit.zoneTempId)
      if (!zoneId) throw new Error('Missing mapped zone ID')
      return {
        space_id: spaceId,
        zone_id: zoneId,
        unit_type: unit.unitType,
        label: unit.label,
        capacity: unit.unitType === 'room' ? (unit.capacity ?? 2) : null,
        grid_row: unit.row,
        grid_col: unit.col,
        col_span: unit.unitType === 'room' ? unit.colSpan : 1,
      }
    })

    const { error: unitsError } = await supabase.from('units').insert(unitRows)
    if (unitsError) {
      await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
      return {
        success: false,
        formError:
          'Could not save your seat map layout. Check for overlapping seats or duplicate labels.',
      }
    }

    // 4. Attach curated & custom tags.
    if (uniqueCuratedIds.length > 0) {
      const { error: curatedInsertError } = await supabase
        .from('space_curated_tags')
        .insert(uniqueCuratedIds.map((tagId) => ({ space_id: spaceId, tag_id: tagId })))
      if (curatedInsertError) {
        await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
        return {
          success: false,
          formError: 'Could not save selected amenity tags. Please try again.',
        }
      }
    }

    if (customTagNames.length > 0) {
      const { error: customInsertError } = await supabase
        .from('space_custom_tags')
        .insert(customTagNames.map((name) => ({ space_id: spaceId, name })))
      if (customInsertError) {
        await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
        return {
          success: false,
          formError:
            'Could not save custom tags. Please ensure names are unique and try again.',
        }
      }
    }

    // 4b. Attach custom rate packages configured in Step 3.
    if (packages.length > 0) {
      const { error: packagesInsertError } = await supabase.from('space_packages').insert(
        packages.map((pkg, idx) => ({
          space_id: spaceId,
          category: pkg.category,
          name: pkg.name,
          duration_minutes: pkg.duration_minutes,
          price_php: pkg.price_php,
          subtitle: pkg.subtitle ?? null,
          position: idx,
        })),
      )
      if (packagesInsertError && !isMissingPackagesSchemaError(packagesInsertError)) {
        await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
        return {
          success: false,
          formError:
            'Could not save your rate packages. Please review Step 3 and try again.',
        }
      }
    }

    // 5. Prepare signed Storage URLs for mandatory Space photos.
    const uploads: WizardSignedUploadInfo[] = []
    for (const file of files) {
      const ext =
        WIZARD_PHOTO_EXTENSIONS[file.type as keyof typeof WIZARD_PHOTO_EXTENSIONS]
      const fileName = `${crypto.randomUUID()}.${ext}`
      const path = `${spaceId}/${fileName}`
      const { data: signed, error: signError } = await supabase.storage
        .from('space-photos')
        .createSignedUploadUrl(path)
      if (signError || !signed) {
        await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
        return {
          success: false,
          formError: 'Could not prepare photo upload links. Nothing was submitted.',
        }
      }
      uploads.push({
        fileName,
        path,
        signedUrl: signed.signedUrl,
        token: signed.token,
      })
    }

    return {
      success: true,
      data: { spaceId, uploads },
    }
  } catch {
    await cleanupSpaceFolderAndRow(supabase, spaceId, user.id)
    return {
      success: false,
      formError:
        'An unexpected error occurred while assembling your Space. Please try again.',
    }
  }
}

/**
 * Rolls back a newly created pending Space if browser photo upload to Storage fails,
 * enforcing that incomplete Spaces never reach Administrators without photos.
 */
export async function rollbackIncompleteSpaceAction(spaceIdInput: string): Promise<void> {
  const spaceId = spaceIdSchema.safeParse(spaceIdInput)
  if (!spaceId.success) return

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  await cleanupSpaceFolderAndRow(supabase, spaceId.data, user.id)
}

/**
 * Finalizes the 5-step Create Space submission after all Storage photos upload cleanly.
 */
export async function finalizeCompleteSpaceAction(spaceIdInput: string): Promise<{
  success: boolean
  formError?: string
}> {
  const spaceId = spaceIdSchema.safeParse(spaceIdInput)
  if (!spaceId.success) {
    return { success: false, formError: 'Invalid Space identifier.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, formError: 'Session expired. Please sign in again.' }
  }

  const [spaceRes, photoListRes] = await Promise.all([
    supabase
      .from('spaces')
      .select('id')
      .eq('id', spaceId.data)
      .eq('host_id', user.id)
      .maybeSingle(),
    supabase.storage.from('space-photos').list(spaceId.data, { limit: 5 }),
  ])

  const hasPhotos = (photoListRes.data ?? []).some(
    (f) => Boolean(f.name) && !f.name.startsWith('.'),
  )
  if (!spaceRes.data || !hasPhotos) {
    await cleanupSpaceFolderAndRow(supabase, spaceId.data, user.id)
    return {
      success: false,
      formError: 'Photo verification failed. Your draft was rolled back cleanly.',
    }
  }

  revalidatePath('/host')
  revalidatePath('/host/spaces')
  revalidatePath('/admin/verification')
  revalidatePath('/admin')
  revalidatePath('/spaces')
  return { success: true }
}
