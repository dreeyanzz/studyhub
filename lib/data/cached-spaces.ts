import { unstable_cache } from 'next/cache'

import { getCuratedTagsCatalog } from '@/lib/data/host-analytics'
import { attachDiscoverySpacePhotos, getDiscoverySpaces } from '@/lib/data/spaces'
import { createPublicClient } from '@/lib/supabase/public'

/**
 * Cached public verified Spaces with photos & live availability (60s TTL, D-055).
 * Matches `/spaces` ISR so authenticated portals like `/seeker` don't pay ~92
 * Storage + RPC calls on every navigation.
 */
export const getCachedDiscoverySpacesWithPhotos = unstable_cache(
  async () => {
    const publicSupabase = createPublicClient()
    const rawSpaces = await getDiscoverySpaces(publicSupabase)
    return attachDiscoverySpacePhotos(publicSupabase, rawSpaces)
  },
  ['discovery-spaces-with-photos'],
  { revalidate: 60 },
)

/**
 * Cached public verified Spaces from the single `discovery_spaces()` RPC (60s TTL).
 * Used by `/admin/map` so switching to Discovery Map avoids re-fetching on every load.
 */
export const getCachedDiscoverySpacesBasic = unstable_cache(
  async () => {
    const publicSupabase = createPublicClient()
    return getDiscoverySpaces(publicSupabase)
  },
  ['discovery-spaces-basic'],
  { revalidate: 60 },
)

/**
 * Cached curated tags catalog (5-minute TTL). Seeded static lookup table used by
 * the Host Space creation wizard on `/host` and `/host/spaces`.
 */
export const getCachedCuratedTagsCatalog = unstable_cache(
  async () => {
    const publicSupabase = createPublicClient()
    return getCuratedTagsCatalog(publicSupabase)
  },
  ['curated-tags-catalog'],
  { revalidate: 300 },
)
