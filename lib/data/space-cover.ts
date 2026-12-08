import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/lib/supabase/database.types'

export const SPACE_PHOTOS_BUCKET = 'space-photos'

/**
 * The public URL of a Space's first gallery photo (oldest upload), used as the
 * photo backdrop behind the Host workspace header (STORY-17). The public Space
 * profile leads with the same photo, so the Host sees the Space as Seekers do.
 *
 * Returns null when the Space has no photos yet or storage cannot be read: the
 * header then falls back to its deep pine ground, and the page never fails
 * because of a decorative image.
 */
export async function getSpaceCoverUrl(
  supabase: SupabaseClient<Database>,
  spaceId: string,
): Promise<string | null> {
  try {
    const { data, error } = await supabase.storage
      .from(SPACE_PHOTOS_BUCKET)
      .list(spaceId, {
        limit: 5,
        sortBy: { column: 'created_at', order: 'asc' },
      })
    if (error || !data) return null
    // Supabase keeps an ".emptyFolderPlaceholder" object in empty folders.
    const first = data.find((file) => Boolean(file.name) && !file.name.startsWith('.'))
    if (!first) return null
    return (
      supabase.storage.from(SPACE_PHOTOS_BUCKET).getPublicUrl(`${spaceId}/${first.name}`)
        .data.publicUrl || null
    )
  } catch {
    return null
  }
}
