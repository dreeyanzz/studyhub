import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import type { Database } from '@/lib/supabase/database.types'

import { getSpaceAvatarPublicUrl, SPACE_AVATARS_BUCKET } from './avatar'

describe('getSpaceAvatarPublicUrl', () => {
  it('returns null when avatarPath is null, undefined, or empty', () => {
    const from = vi.fn()
    const client = { storage: { from } } as unknown as SupabaseClient<Database>

    expect(getSpaceAvatarPublicUrl(client, null)).toBeNull()
    expect(getSpaceAvatarPublicUrl(client, undefined)).toBeNull()
    expect(getSpaceAvatarPublicUrl(client, '')).toBeNull()
    expect(from).not.toHaveBeenCalled()
  })

  it('resolves public URL from the dedicated space-avatars bucket', () => {
    const getPublicUrl = vi.fn().mockReturnValue({
      data: {
        publicUrl:
          'https://example.test/storage/v1/object/public/space-avatars/space-1/logo.webp',
      },
    })
    const from = vi.fn().mockReturnValue({ getPublicUrl })
    const client = { storage: { from } } as unknown as SupabaseClient<Database>

    const url = getSpaceAvatarPublicUrl(client, 'space-1/logo.webp')

    expect(from).toHaveBeenCalledWith(SPACE_AVATARS_BUCKET)
    expect(getPublicUrl).toHaveBeenCalledWith('space-1/logo.webp')
    expect(url).toBe(
      'https://example.test/storage/v1/object/public/space-avatars/space-1/logo.webp',
    )
  })
})
