import type { Metadata, Viewport } from 'next'
import { redirect } from 'next/navigation'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { getCuratedTagsCatalog, getHostPortalAnalytics } from '@/lib/data/host-analytics'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'

import { CreateSpaceWizardDialog } from './_components/create-space-wizard-dialog'
import { HostAnalyticsPanel } from './_components/host-analytics-panel'
import { HostMotionStack, HostMotionTile } from './_components/host-motion'
import { SpaceList, type SpaceSetupStatus } from './_components/space-list'

export const metadata: Metadata = {
  title: 'Host dashboard',
  description:
    'Manage your Worq Spaces, monitor live seat occupancy and holds, and jump into check-in and seat maps.',
  openGraph: {
    title: 'Host dashboard — Worq',
    description:
      'Manage your Worq Spaces, monitor live seat occupancy and holds, and jump into check-in and seat maps.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Host dashboard — Worq',
    description:
      'Manage your Worq Spaces, monitor live seat occupancy and holds, and jump into check-in and seat maps.',
    images: ['/images/public-landing/share.jpg'],
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

// The Server Actions redirect here with one of these values after a save (STORY-05
// design §2.6, STORY-20 design §3). Anything else in the query string is ignored, so
// the page never echoes text someone put in a link.
function noticeText(notice: string | string[] | undefined) {
  switch (notice) {
    case 'created':
      return 'Space created with seat map, photos, and tags. It is now pending verification.'
    case 'updated':
      return 'Space changes saved.'
    // V6: a Verified Space's name, address or pin changed (D-079).
    case 'reverify':
      return 'Space changes saved. It is back to Pending verification until an Administrator reviews it.'
    // V8 (D-084).
    case 'resubmitted':
      return 'Space resubmitted for verification.'
    case 'deleted':
      return 'Space deleted.'
    default:
      return null
  }
}

/**
 * The Host operational home (STORY-05, STORY-17, D-031, D-100):
 * Structured as clean direct <section> bands inside <main>, each aligned to the
 * 1280px .wrap edges:
 *   1. #overview (hero): greeting, primary Add a Space CTA, live KPI strip, and
 *      interactive occupancy & seat-mix visuals.
 *   2. #spaces: status-segregated Verified, Pending verification, and Needs action
 *      horizontal Space rows with <SpaceAvatar />, occupancy bars, and 1-click actions.
 *   3. #breakdown: dealt word-highlight operational statement, status filter tabs,
 *      per-Space unit breakdown, and closing public map link.
 */
export default async function HostPage({ searchParams }: PageProps<'/host'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // Only Hosts reach /host (D-099), and only Hosts may insert a Space (STORY-01).
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle()
  const canCreate = profile?.role === 'host'
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || null

  const [spacesResult, curatedTags] = await Promise.all([
    supabase
      .from('spaces')
      .select(
        'id, name, description, address, opens_at, closes_at, status, status_reason, updated_at, avatar_path',
      )
      .eq('host_id', user.id)
      .order('updated_at', { ascending: false })
      .order('name', { ascending: true }),
    canCreate ? getCuratedTagsCatalog(supabase) : Promise.resolve([]),
  ])

  let { data: spaces, error } = spacesResult
  if (error && isMissingAvatarColumnError(error)) {
    const fallback = await supabase
      .from('spaces')
      .select(
        'id, name, description, address, opens_at, closes_at, status, status_reason, updated_at',
      )
      .eq('host_id', user.id)
      .order('updated_at', { ascending: false })
      .order('name', { ascending: true })
    spaces = fallback.data?.map((row) => ({ ...row, avatar_path: null })) ?? null
    error = fallback.error
  }
  const notice = noticeText((await searchParams).notice)
  const hasSpaces = Boolean(spaces && spaces.length > 0)

  const setupBySpaceId: Record<string, SpaceSetupStatus> = {}
  const avatarUrlBySpaceId: Record<string, string | null> = {}
  if (spaces && spaces.length > 0) {
    for (const s of spaces) {
      avatarUrlBySpaceId[s.id] = getSpaceAvatarPublicUrl(supabase, s.avatar_path)
    }
    const spaceIds = spaces.map((s) => s.id)
    const [unitsRes, curatedRes, customRes, photoLists] = await Promise.all([
      supabase.from('units').select('space_id').in('space_id', spaceIds),
      supabase.from('space_curated_tags').select('space_id').in('space_id', spaceIds),
      supabase.from('space_custom_tags').select('space_id').in('space_id', spaceIds),
      Promise.all(
        spaceIds.map((id) =>
          supabase.storage.from('space-photos').list(id, { limit: 5 }),
        ),
      ),
    ])

    const unitSpaceIds = new Set((unitsRes.data ?? []).map((r) => r.space_id))
    const tagSpaceIds = new Set([
      ...(curatedRes.data ?? []).map((r) => r.space_id),
      ...(customRes.data ?? []).map((r) => r.space_id),
    ])

    spaces.forEach((s, index) => {
      const files = photoLists[index]?.data ?? []
      const hasPhotos = files.some((f) => Boolean(f.name) && !f.name.startsWith('.'))
      setupBySpaceId[s.id] = {
        hasUnits: unitSpaceIds.has(s.id),
        hasPhotos,
        hasTags: tagSpaceIds.has(s.id),
      }
    })
  }

  const analytics = await getHostPortalAnalytics(
    supabase,
    (spaces ?? []).map((s) => ({ id: s.id, name: s.name, status: s.status })),
  )

  const spaceCount = spaces?.length ?? 0
  const leadSummary = hasSpaces
    ? `${spaceCount} ${spaceCount === 1 ? 'Space' : 'Spaces'} tracked with ${analytics.availableUnits} of ${analytics.totalUnits} units open right now.`
    : 'Add your first Space with a seat map, photos, and tags to start taking holds.'

  return (
    <>
      {/* Screen 1: Operational Overview Hero */}
      <section
        id="overview"
        className="hero wq-hs-hero wrap-anywhere"
        data-enter
        aria-labelledby="host-page-title"
      >
        <div className="wrap wq-hs-hero__wrap">
          <div className="hero-text grid gap-5">
            <div className="wq-hs-header">
              <div className="wq-hs-header__main">
                <p className="wq-hs-kicker">Host dashboard</p>
                <h1 id="host-page-title" className="wq-hs-title">
                  {firstName ? `${firstName}’s Spaces` : 'Manage your Spaces'}
                </h1>
                <p className="wq-hs-lead">{leadSummary}</p>
              </div>

              {canCreate ? (
                <div className="wq-hs-header__actions">
                  <CreateSpaceWizardDialog
                    curatedTags={curatedTags}
                    triggerLabel="Add a Space"
                    triggerVariant="default"
                  />
                </div>
              ) : null}
            </div>

            {notice ? (
              <Alert
                role="status"
                className="rounded-[14px] border border-[#215c3f]/28 bg-[#e3efd6] px-4 py-3 text-[#173c2d] shadow-none"
              >
                <AlertTitle className="text-[15px] font-semibold text-[#173c2d]">
                  {notice}
                </AlertTitle>
              </Alert>
            ) : null}

            {hasSpaces ? (
              <div data-ui="host-telemetry">
                <HostMotionStack className="grid gap-5">
                  <HostMotionTile>
                    <HostAnalyticsPanel analytics={analytics} section="overview" />
                  </HostMotionTile>
                </HostMotionStack>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Screen 2: Owned Spaces Portfolio */}
      <section
        id="spaces"
        className="section wq-hs-section wq-hs-section--spaces wrap-anywhere"
        aria-labelledby="your-spaces-heading"
      >
        <div className="wrap wq-hs-section__wrap">
          <div className="wq-hs-section-head">
            <div className="space-y-0.5">
              <h2 id="your-spaces-heading" className="wq-hs-section-title">
                Your Spaces
              </h2>
              <p className="text-[16px] text-[#3c4d41]">
                Jump straight into live occupancy, check-in, or seat maps for each Space.
              </p>
            </div>

            {spaces && spaces.length > 0 ? (
              <span className="font-mono text-[13px] font-medium text-[#3c4d41] tabular-nums">
                {spaces.length === 1 ? '1 Space' : `${spaces.length} Spaces`}
              </span>
            ) : null}
          </div>

          {error || !spaces ? (
            <Alert
              variant="destructive"
              className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
            >
              <AlertDescription className="text-[15px] text-[#7a1a12]">
                We could not load your Spaces. Refresh the page to try again.
              </AlertDescription>
            </Alert>
          ) : (
            <SpaceList
              spaces={spaces}
              canCreate={canCreate}
              setupBySpaceId={setupBySpaceId}
              analyticsBySpaceId={analytics.bySpaceId}
              avatarUrlBySpaceId={avatarUrlBySpaceId}
            />
          )}
        </div>
      </section>

      {/* Screen 3: Per-Space Breakdown & Word-Highlight Moment */}
      {hasSpaces ? (
        <section
          id="breakdown"
          className="section wq-hs-section wq-hs-section--ground wq-hs-section--breakdown wrap-anywhere"
          aria-labelledby="space-breakdown-heading"
        >
          <div className="wrap wq-hs-section__wrap">
            <HostAnalyticsPanel
              analytics={analytics}
              section="breakdown"
              closingAction={
                canCreate ? (
                  <CreateSpaceWizardDialog
                    curatedTags={curatedTags}
                    triggerLabel="Add a Space"
                    triggerVariant="default"
                  />
                ) : null
              }
            />
          </div>
        </section>
      ) : null}
    </>
  )
}
