import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/lib/supabase/database.types'

export const SPACE_AVATARS_BUCKET = 'space-avatars'

/**
 * Resolves a Space's nullable `avatar_path` (in the dedicated `space-avatars`
 * bucket) to a public URL, completely independent of `space-photos` gallery images.
 */
export function getSpaceAvatarPublicUrl(
  supabase: SupabaseClient<Database>,
  avatarPath: string | null | undefined,
): string | null {
  if (!avatarPath) return null
  return supabase.storage.from(SPACE_AVATARS_BUCKET).getPublicUrl(avatarPath).data
    .publicUrl
}

/**
 * Returns true when PostgREST rejects a query because the `avatar_path` migration
 * has not been applied to the connected database yet (Postgres error 42703).
 */
export function isMissingAvatarColumnError(
  error: { code?: string | null; message?: string | null } | null | undefined,
): boolean {
  if (!error) return false
  return (
    error.code === '42703' ||
    Boolean(error.message && error.message.includes('avatar_path'))
  )
}
