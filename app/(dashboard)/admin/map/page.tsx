import '@/app/(public)/spaces/leaflet-overrides.css'

import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, ChevronDown, Compass, ExternalLink, MapPin, X } from 'lucide-react'

import type { UnverifiedFocusSpace } from '@/app/(public)/spaces/_components/discovery-map'
import { DiscoveryShell } from '@/app/(public)/spaces/_components/discovery-shell'
import { buttonVariants } from '@/components/ui/button'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getCachedDiscoverySpacesBasic } from '@/lib/data/cached-spaces'
import { CEBU_CAMPUSES } from '@/lib/geo/campuses'
import { haversineDistance } from '@/lib/geo/haversine'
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

function findNearestCampus(latitude: number | null, longitude: number | null) {
  if (latitude === null || longitude === null) return null
  let nearest: { name: string; distanceKm: number } | null = null
  for (const campus of CEBU_CAMPUSES) {
    const distanceKm = haversineDistance(
      latitude,
      longitude,
      campus.latitude,
      campus.longitude,
    )
    if (!nearest || distanceKm < nearest.distanceKm) {
      nearest = { name: campus.name, distanceKm }
    }
  }
  return nearest
}

function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${km.toFixed(1)} km`
}

/**
 * In-portal Discovery Map & Pin Verification view for Administrators (STORY-17):
 * Keeps the Administrator sidebar pinned on the left while letting Admins inspect
 * verified map coverage, one-click pin Pending Spaces to verify campus vicinity,
 * and open the public map (/spaces, #482).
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

  const { spaceId } = await searchParams

  // Parallelize Administrator role check, cached verified Spaces, and Pending Spaces.
  const [profileRes, spaces, pendingRes] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    getCachedDiscoverySpacesBasic(),
    supabase
      .from('spaces')
      .select('id, name, address, latitude, longitude, status')
      .eq('status', 'pending')
      .order('status_changed_at', { ascending: true })
      .limit(12),
  ])
  const profile = profileRes.data

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  const pendingSpaces = (pendingRes.data ?? []).map((item) => ({
    ...item,
    nearestCampus: findNearestCampus(item.latitude, item.longitude),
  }))

  const initialFocusSpaceId: string | undefined =
    spaceId && spaces.some((s) => s.id === spaceId) ? spaceId : undefined

  let unverifiedFocusSpace: UnverifiedFocusSpace | null = null

  // Pin a Pending/Rejected/Taken-down Space separately with its real status so
  // Admins can verify its location & campus vicinity without mixing it into Verified cards.
  if (spaceId && !initialFocusSpaceId) {
    const matchedPending = pendingSpaces.find((p) => p.id === spaceId)
    const targetSpace =
      matchedPending ??
      (
        await supabase
          .from('spaces')
          .select('id, name, address, latitude, longitude, status')
          .eq('id', spaceId)
          .maybeSingle()
      ).data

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

  const focusedNearestCampus = unverifiedFocusSpace
    ? findNearestCampus(unverifiedFocusSpace.latitude, unverifiedFocusSpace.longitude)
    : null

  return (
    <div className="space-y-5 wrap-anywhere">
      <header className="wq-ad-header">
        <div className="min-w-0 space-y-1.5">
          <p className="wq-ad-eyebrow">
            <Compass className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Administrator Map · Location Verification</span>
          </p>
          <h1 className="wq-ad-title wrap-anywhere">Discovery Map</h1>
          <p className="wq-ad-sub">
            {spaces.length} verified {spaces.length === 1 ? 'Space' : 'Spaces'} live on
            the map
            {pendingSpaces.length > 0
              ? ` · ${pendingSpaces.length} pending location check`
              : ' · No pending pins to check'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingSpaces.length > 0 && (
            <details className="group relative">
              <summary className="inline-flex min-h-[48px] cursor-pointer list-none items-center gap-2 rounded-[10px] border border-[#b79248]/45 bg-[#faf3de] px-4 py-2 text-xs font-semibold text-[#45360b] transition-colors hover:bg-[#f7ecc9] [&::-webkit-details-marker]:hidden">
                <MapPin className="size-3.5 shrink-0 text-[#8b6b29]" aria-hidden="true" />
                <span>Pin check ({pendingSpaces.length})</span>
                <ChevronDown
                  className="size-3.5 shrink-0 transition-transform duration-150 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="absolute left-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[14px] border border-[rgba(23,60,45,0.16)] bg-[#ffffff] shadow-[0_18px_40px_-14px_rgba(23,60,45,0.25)] xl:right-0 xl:left-auto">
                <div className="flex items-center justify-between border-b border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] px-3.5 py-2.5 text-[11px] font-semibold text-[#3c4d41]">
                  <span>Pending Spaces</span>
                  <Link
                    href="/admin/verification?tab=pending"
                    className="text-[#215c3f] hover:underline"
                  >
                    Open queue
                  </Link>
                </div>
                <ul className="max-h-72 divide-y divide-[rgba(23,60,45,0.08)] overflow-y-auto">
                  {pendingSpaces.map((item) => {
                    const isSelected = unverifiedFocusSpace?.id === item.id
                    return (
                      <li key={item.id}>
                        <Link
                          href={`/admin/map?spaceId=${item.id}`}
                          aria-current={isSelected ? 'page' : undefined}
                          className={cn(
                            'flex min-h-[44px] items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors',
                            isSelected
                              ? 'bg-[#faf3de]/80 font-semibold text-[#45360b]'
                              : 'text-[#173c2d] hover:bg-[#eff4e8]',
                          )}
                        >
                          <span className="truncate font-medium">{item.name}</span>
                          {item.nearestCampus ? (
                            <span className="shrink-0 font-mono text-[11px] text-[#3c4d41]">
                              {formatDistanceKm(item.nearestCampus.distanceKm)}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </details>
          )}

          <Link
            href="/spaces"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-[48px] max-w-full shrink gap-2 rounded-[10px] border-[rgba(23,60,45,0.2)] bg-[#ffffff] px-4 py-2 text-xs font-semibold whitespace-normal text-[#173c2d] shadow-none hover:border-[#215c3f] hover:bg-[#eff4e8]',
            )}
          >
            <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
            Open the public map
          </Link>
        </div>
      </header>

      {/* Focused Unverified Space Coordinate & Campus Vicinity Banner */}
      {unverifiedFocusSpace && (
        <div
          role="region"
          aria-label="Focused unverified Space"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#b79248]/45 bg-[#faf3de] px-4 py-3.5 text-[#45360b]"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#e7cb83]/60 text-[#45360b]">
              <MapPin className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[#45360b] uppercase">
                {unverifiedFocusSpace.statusLabel} · Not listed publicly
              </p>
              <p className="truncate font-heading text-base font-semibold text-[#173c2d]">
                {unverifiedFocusSpace.name}
              </p>
              <p className="truncate text-xs text-[#45360b]/90">
                {unverifiedFocusSpace.address}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 font-mono text-[11px] text-[#45360b]">
                {unverifiedFocusSpace.latitude !== null &&
                unverifiedFocusSpace.longitude !== null ? (
                  <span>
                    Coords: {unverifiedFocusSpace.latitude.toFixed(5)},{' '}
                    {unverifiedFocusSpace.longitude.toFixed(5)}
                  </span>
                ) : (
                  <span className="font-semibold text-[#7a1a12]">
                    No map pin coordinates set
                  </span>
                )}
                {focusedNearestCampus ? (
                  <span>
                    · Nearest hub: {formatDistanceKm(focusedNearestCampus.distanceKm)}{' '}
                    from {focusedNearestCampus.name}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/map"
              className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[#b79248]/40 bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#45360b] transition hover:bg-white"
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>Clear pin</span>
            </Link>
            <Link
              href={`/admin/verification?tab=${unverifiedFocusSpace.status}`}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-[10px] border border-[#b79248]/45 bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#173c2d] transition hover:bg-[#f7ecc9]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Back to Space Verification</span>
            </Link>
          </div>
        </div>
      )}

      <div className="flex h-[calc(100dvh-13rem)] min-h-[580px] flex-col">
        <DiscoveryShell
          spaces={spaces}
          initialFocusSpaceId={initialFocusSpaceId}
          unverifiedFocusSpace={unverifiedFocusSpace}
          initialAuthenticated
          className="wq-disc--admin"
        />
      </div>
    </div>
  )
}
