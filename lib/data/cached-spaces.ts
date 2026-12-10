import { unstable_cache } from 'next/cache'

import { getCuratedTagsCatalog } from '@/lib/data/host-analytics'
import { attachDiscoverySpacePhotos, getDiscoverySpaces } from '@/lib/data/spaces'
import { createPublicClient } from '@/lib/supabase/public'

async function fetchDiscoverySpacesWithPhotos() {
  const publicSupabase = createPublicClient()
  const rawSpaces = await getDiscoverySpaces(publicSupabase)
  return attachDiscoverySpacePhotos(publicSupabase, rawSpaces)
}

async function fetchDiscoverySpacesBasic() {
  const publicSupabase = createPublicClient()
  return getDiscoverySpaces(publicSupabase)
}

async function fetchCuratedTagsCatalog() {
  const publicSupabase = createPublicClient()
  return getCuratedTagsCatalog(publicSupabase)
}

const cachedDiscoverySpacesWithPhotos = unstable_cache(
  fetchDiscoverySpacesWithPhotos,
  ['discovery-spaces-with-photos'],
  { revalidate: 60 },
)

const cachedDiscoverySpacesBasic = unstable_cache(
  fetchDiscoverySpacesBasic,
  ['discovery-spaces-basic'],
  { revalidate: 60 },
)

const cachedCuratedTagsCatalog = unstable_cache(
  fetchCuratedTagsCatalog,
  ['curated-tags-catalog'],
  { revalidate: 300 },
)

/**
 * Cached public verified Spaces with photos & live availability (60s TTL, D-055).
 * Bypasses cache when `PLAYWRIGHT_DISABLE_ISR=1` so E2E tests see freshly seeded Spaces.
 */
export function getCachedDiscoverySpacesWithPhotos() {
  if (process.env.PLAYWRIGHT_DISABLE_ISR === '1') {
    return fetchDiscoverySpacesWithPhotos()
  }
  return cachedDiscoverySpacesWithPhotos()
}

/**
 * Cached public verified Spaces from the single `discovery_spaces()` RPC (60s TTL).
 * Bypasses cache when `PLAYWRIGHT_DISABLE_ISR=1` so E2E tests see freshly seeded Spaces.
 */
export function getCachedDiscoverySpacesBasic() {
  if (process.env.PLAYWRIGHT_DISABLE_ISR === '1') {
    return fetchDiscoverySpacesBasic()
  }
  return cachedDiscoverySpacesBasic()
}

/**
 * Cached curated tags catalog (5-minute TTL). Seeded static lookup table used by
 * the Host Space creation wizard on `/host` and `/host/spaces`.
 */
export function getCachedCuratedTagsCatalog() {
  if (process.env.PLAYWRIGHT_DISABLE_ISR === '1') {
    return fetchCuratedTagsCatalog()
  }
  return cachedCuratedTagsCatalog()
}
