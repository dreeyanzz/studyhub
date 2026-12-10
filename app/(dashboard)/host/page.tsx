import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowRight, LayoutGrid, ScanLine } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { getCachedCuratedTagsCatalog } from '@/lib/data/cached-spaces'
import { fetchHostUnitStates, getHostPortalAnalytics } from '@/lib/data/host-analytics'
import { getHostDashboardExtras } from '@/lib/data/host-dashboard'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'

import { CreateSpaceWizardDialog } from './_components/create-space-wizard-dialog'
import { HostAnalyticsPanel } from './_components/host-analytics-panel'
import { HostAttentionCard } from './_components/host-attention-card'
import { HostMotionStack, HostMotionTile } from './_components/host-motion'
import { HostRecentReviewsCard } from './_components/host-recent-reviews-card'
import { SpaceList } from './_components/space-list'

export const metadata: Metadata = {
  title: 'Host dashboard',
  description:
    'Monitor live seat occupancy, active holds, mapped units, and ratings across your Worq Spaces.',
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * Host operational dashboard at /host (STORY-05, STORY-17, D-031, D-100):
 * Dedicated live telemetry overview (KPIs, Occupancy by Space, Unit state mix,
 * 30s auto-refresh, and right-click Metric Inspector). Space management lives at
 * /host/spaces.
 */
export default async function HostPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // Only Hosts reach /host (D-099), and only Hosts may insert a Space (STORY-01).
  // Parallelize profile, Host Spaces, and cached curated tags into a single round-trip.
  const [profileRes, spacesResult, rawCuratedTags] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    supabase
      .from('spaces')
      .select('id, name, status, avatar_path, opens_at, closes_at')
      .eq('host_id', user.id)
      .order('updated_at', { ascending: false })
      .order('name', { ascending: true }),
    getCachedCuratedTagsCatalog(),
  ])
  const canCreate = profileRes.data?.role === 'host'
  const curatedTags = canCreate ? rawCuratedTags : []

  let { data: spaces, error } = spacesResult
  if (error && isMissingAvatarColumnError(error)) {
    const fallback = await supabase
      .from('spaces')
      .select('id, name, status, opens_at, closes_at')
      .eq('host_id', user.id)
      .order('updated_at', { ascending: false })
      .order('name', { ascending: true })
    spaces = fallback.data?.map((row) => ({ ...row, avatar_path: null })) ?? null
    error = fallback.error
  }

  const hasSpaces = Boolean(spaces && spaces.length > 0)
  // Occupancy and the Check-in desk only work on a Verified Space (the Your Spaces card
  // offers them only there), so Quick Launch lists Verified Spaces only.
  const quickLaunchSpaces = (spaces ?? [])
    .filter((space) => space.status === 'verified')
    .slice(0, 3)
  const avatarUrlBySpaceId: Record<string, string | null> = {}
  if (spaces && spaces.length > 0) {
    for (const s of spaces) {
      avatarUrlBySpaceId[s.id] = getSpaceAvatarPublicUrl(supabase, s.avatar_path)
    }
  }

  // One round of unit_states() calls feeds the charts and "What needs you" (TSK-17.8).
  const spaceRows = spaces ?? []
  const unitStatesBySpaceId = await fetchHostUnitStates(
    supabase,
    spaceRows.map((s) => s.id),
  )
  const [analytics, extras] = await Promise.all([
    getHostPortalAnalytics(
      supabase,
      spaceRows.map((s) => ({ id: s.id, name: s.name, status: s.status })),
      unitStatesBySpaceId,
    ),
    getHostDashboardExtras(supabase, spaceRows, unitStatesBySpaceId),
  ])

  return (
    <section
      id="overview"
      className="hero wq-hs-hero wq-hs-hero--full wrap-anywhere"
      data-enter
      aria-labelledby="host-dashboard-heading"
    >
      <div className="wrap wq-hs-hero__wrap">
        <div className="wq-hs-section-head wq-hs-section-head--inline">
          <h1 id="host-dashboard-heading" className="wq-hs-section-title">
            Dashboard
          </h1>

          <div className="wq-hs-header__actions">
            {hasSpaces ? (
              <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                <span>Your Spaces</span>
                <ArrowRight aria-hidden="true" className="size-4 text-[#215c3f]" />
              </Link>
            ) : canCreate ? (
              <CreateSpaceWizardDialog
                curatedTags={curatedTags}
                triggerLabel="Add a Space"
                triggerVariant="default"
              />
            ) : null}
          </div>
        </div>

        {error || !spaces ? (
          <Alert
            variant="destructive"
            className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
          >
            <AlertDescription className="text-[15px] text-[#7a1a12]">
              We could not load your dashboard. Refresh the page to try again.
            </AlertDescription>
          </Alert>
        ) : hasSpaces ? (
          <div data-ui="host-telemetry">
            <HostMotionStack className="grid gap-5">
              <HostMotionTile>
                <HostAnalyticsPanel
                  analytics={analytics}
                  avatarUrlBySpaceId={avatarUrlBySpaceId}
                />
              </HostMotionTile>
              <HostMotionTile>
                <div className="wq-hs-dashboard-row">
                  <HostAttentionCard items={extras.attention} loaded={extras.loaded} />
                  <HostRecentReviewsCard
                    reviews={extras.recentReviews}
                    loaded={extras.loaded}
                  />
                </div>
              </HostMotionTile>
              {quickLaunchSpaces.length > 0 ? (
                <HostMotionTile>
                  <section
                    aria-labelledby="host-quick-launch-heading"
                    className="wq-hs-panel grid gap-3 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2
                        id="host-quick-launch-heading"
                        className="font-heading text-[18px] font-semibold tracking-[-0.02em] text-[#173c2d]"
                      >
                        Quick Launch
                      </h2>
                      <Link
                        href="/host/spaces"
                        className="inline-flex min-h-12 items-center px-1 text-[14px] font-semibold text-[#215c3f] underline underline-offset-4 hover:text-[#184730]"
                      >
                        All Spaces ({spaces.length})
                      </Link>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {quickLaunchSpaces.map((space) => (
                        <div
                          key={space.id}
                          className="flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3"
                        >
                          <span className="min-w-0 font-heading text-[15px] font-semibold wrap-anywhere text-[#173c2d]">
                            {space.name}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/host/spaces/${space.id}/occupancy`}
                              className="inline-flex min-h-12 items-center gap-1.5 rounded-[10px] border border-[#173c2d]/16 bg-white px-3 text-[13px] font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
                            >
                              <LayoutGrid
                                aria-hidden="true"
                                className="size-3.5 text-[#215c3f]"
                              />
                              <span>Occupancy</span>
                              <span className="sr-only"> for {space.name}</span>
                            </Link>
                            <Link
                              href={`/host/spaces/${space.id}/check-in`}
                              className="inline-flex min-h-12 items-center gap-1.5 rounded-[10px] bg-[#215c3f] px-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#184730]"
                            >
                              <ScanLine aria-hidden="true" className="size-3.5" />
                              <span>Check-in</span>
                              <span className="sr-only"> for {space.name}</span>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </HostMotionTile>
              ) : null}
            </HostMotionStack>
          </div>
        ) : (
          <SpaceList spaces={[]} canCreate={canCreate} />
        )}
      </div>
    </section>
  )
}
