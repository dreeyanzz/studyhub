import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Compass, ExternalLink, MapPin } from 'lucide-react'

import type { UnverifiedFocusSpace } from '@/app/(public)/spaces/_components/discovery-map'
import { DiscoveryShell } from '@/app/(public)/spaces/_components/discovery-shell'
import { buttonVariants } from '@/components/ui/button'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getDiscoverySpaces } from '@/lib/data/spaces'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Discovery Map · Administrator Console',
}

const UNVERIFIED_STATUS_LABELS: Record<'pending' | 'rejected' | 'taken_down', string> = {
  pending: 'Pending verification',
  rejected: 'Rejected',
  taken_down: 'Taken down',
}

/**
 * In-portal Discovery Map view for Administrators (STORY-17):
 * Keeps the Administrator sidebar pinned on the left while rendering the live
 * Metro Cebu Discovery Map & verified Space list on the right. Supports `?spaceId=`
 * so inspecting any Space (including Pending, Rejected, or Taken down) pins and
 * zooms to its exact coordinates without misrepresenting it as Verified.
 * "Open the public map" leads to /spaces, as Seekers see it, even while no Space
 * is Verified (#482).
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

  const initialFocusSpaceId: string | undefined =
    spaceId && spaces.some((s) => s.id === spaceId) ? spaceId : undefined

  let unverifiedFocusSpace: UnverifiedFocusSpace | null = null

  // If the admin clicked "Verify address on Discovery Map" for a Pending/Rejected/Taken-down
  // Space, pin it separately with its real status instead of mixing it into Verified cards.
  if (spaceId && !initialFocusSpaceId) {
    const { data: targetSpace } = await supabase
      .from('spaces')
      .select('id, name, address, latitude, longitude, status')
      .eq('id', spaceId)
      .maybeSingle()

    if (
      targetSpace &&
      (targetSpace.status === 'pending' ||
        targetSpace.status === 'rejected' ||
        targetSpace.status === 'taken_down')
    ) {
      unverifiedFocusSpace = {
        id: targetSpace.id,
        name: targetSpace.name,
        address: targetSpace.address,
        status: targetSpace.status,
        statusLabel: UNVERIFIED_STATUS_LABELS[targetSpace.status],
        latitude: targetSpace.latitude,
        longitude: targetSpace.longitude,
      }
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
        <div className="flex max-w-sm min-w-0 flex-col items-start gap-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Inspect live verified Spaces on the Metro Cebu map without leaving the
            Administrator Console.
          </p>
          <Link
            href="/spaces"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 max-w-full shrink gap-2 rounded-xl px-4 py-2 whitespace-normal',
            )}
          >
            <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
            Open the public map
          </Link>
        </div>
      </header>

      {unverifiedFocusSpace && (
        <div
          role="region"
          aria-label="Focused unverified Space"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/90 bg-amber-50/90 px-4 py-3.5 text-amber-950 shadow-xs"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900">
              <MapPin className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="font-mono text-[11px] font-bold tracking-wider text-amber-900 uppercase">
                {unverifiedFocusSpace.statusLabel} · Not listed publicly
              </p>
              <p className="truncate font-heading text-base font-bold text-foreground">
                {unverifiedFocusSpace.name}
              </p>
              <p className="truncate text-xs text-amber-900/80">
                {unverifiedFocusSpace.address}
              </p>
            </div>
          </div>
          <Link
            href={`/admin/verification?tab=${unverifiedFocusSpace.status}`}
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-950 shadow-2xs transition hover:bg-amber-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Space Verification</span>
          </Link>
        </div>
      )}

      <DiscoveryShell
        spaces={spaces}
        initialFocusSpaceId={initialFocusSpaceId}
        unverifiedFocusSpace={unverifiedFocusSpace}
      />
    </div>
  )
}
