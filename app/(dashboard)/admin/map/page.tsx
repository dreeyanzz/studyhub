import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Compass } from 'lucide-react'

import { DiscoveryShell } from '@/app/(public)/spaces/_components/discovery-shell'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getDiscoverySpaces, type VerifiedSpaceSearchResult } from '@/lib/data/spaces'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Discovery Map · Administrator Console',
}

/**
 * In-portal Discovery Map view for Administrators (STORY-17):
 * Keeps the Administrator sidebar pinned on the left while rendering the live
 * Metro Cebu Discovery Map & Space list on the right. Supports `?spaceId=` so
 * inspecting a Space can jump straight to its pin on the map.
 */
export default async function AdminDiscoveryMapPage({
  searchParams,
}: {
  searchParams: Promise<{ spaceId?: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin%2Fmap')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  const { spaceId } = await searchParams
  const spaces = await getDiscoverySpaces(supabase)

  let mapSpaces = spaces
  let initialFocusSpaceId: string | undefined =
    spaceId && spaces.some((s) => s.id === spaceId) ? spaceId : undefined

  // If the admin clicked "Verify address on Discovery Map" for a Pending/Rejected/Taken-down
  // Space, include that Space so the map pins and zooms directly to its location.
  if (spaceId && !initialFocusSpaceId) {
    const { data: targetSpace } = await supabase
      .from('spaces')
      .select('id, name, address, description, latitude, longitude, opens_at, closes_at')
      .eq('id', spaceId)
      .maybeSingle()

    if (targetSpace) {
      const syntheticItem: VerifiedSpaceSearchResult = {
        id: targetSpace.id,
        name: targetSpace.name,
        address: targetSpace.address,
        description: targetSpace.description ?? null,
        latitude: targetSpace.latitude,
        longitude: targetSpace.longitude,
        opens_at: targetSpace.opens_at,
        closes_at: targetSpace.closes_at,
        price_tier: 'free',
        distance_km: null,
        curated_tags: [],
        custom_tags: [],
        review_count: 0,
        avg_overall: null,
      }
      mapSpaces = [syntheticItem, ...spaces]
      initialFocusSpaceId = targetSpace.id
    }
  }

  return (
    <div className="space-y-6 wrap-anywhere">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="min-w-0 space-y-1.5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Compass className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Administrator Shortcut · Live Map</span>
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-[-0.03em] wrap-anywhere text-foreground sm:text-4xl">
            Discovery Map
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          Inspect live verified Spaces on the Metro Cebu map without leaving the
          Administrator Console.
        </p>
      </header>

      <DiscoveryShell spaces={mapSpaces} initialFocusSpaceId={initialFocusSpaceId} />
    </div>
  )
}
