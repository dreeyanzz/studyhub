import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'

import type { Database } from '@/lib/supabase/database.types'

import { getSpaceCoverUrl, SPACE_PHOTOS_BUCKET } from './space-cover'

function clientWith(list: ReturnType<typeof vi.fn>) {
  const getPublicUrl = vi.fn((path: string) => ({
    data: { publicUrl: `https://cdn.example.test/${path}` },
  }))
  const from = vi.fn(() => ({ list, getPublicUrl }))
  return {
    client: { storage: { from } } as unknown as SupabaseClient<Database>,
    from,
    getPublicUrl,
  }
}

describe('getSpaceCoverUrl', () => {
  it('returns the oldest real photo, skipping the folder placeholder', async () => {
    const list = vi.fn().mockResolvedValue({
      data: [
        { name: '.emptyFolderPlaceholder' },
        { name: 'front.jpg' },
        { name: 'b.jpg' },
      ],
      error: null,
    })
    const { client, from } = clientWith(list)

    await expect(getSpaceCoverUrl(client, 'space-1')).resolves.toBe(
      'https://cdn.example.test/space-1/front.jpg',
    )
    expect(from).toHaveBeenCalledWith(SPACE_PHOTOS_BUCKET)
    expect(list).toHaveBeenCalledWith('space-1', {
      limit: 5,
      sortBy: { column: 'created_at', order: 'asc' },
    })
  })

  it('returns null when the Space has no photos', async () => {
    const list = vi.fn().mockResolvedValue({
      data: [{ name: '.emptyFolderPlaceholder' }],
      error: null,
    })
    await expect(getSpaceCoverUrl(clientWith(list).client, 'space-1')).resolves.toBeNull()
  })

  it('returns null on a storage error instead of failing the page', async () => {
    const list = vi.fn().mockResolvedValue({ data: null, error: { message: 'denied' } })
    await expect(getSpaceCoverUrl(clientWith(list).client, 'space-1')).resolves.toBeNull()
  })

  it('returns null when storage throws', async () => {
    const list = vi.fn().mockRejectedValue(new Error('network'))
    await expect(getSpaceCoverUrl(clientWith(list).client, 'space-1')).resolves.toBeNull()
  })
})
