import type { Metadata, Viewport } from 'next'
import { redirect } from 'next/navigation'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { getCuratedTagsCatalog, getHostPortalAnalytics } from '@/lib/data/host-analytics'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'

import { CreateSpaceWizardDialog } from '../_components/create-space-wizard-dialog'
import { HostNoticeBanner } from '../_components/host-notice-banner'
import { SpaceList, type SpaceSetupStatus } from '../_components/space-list'

export const metadata: Metadata = {
  title: 'Your Spaces',
  description:
    'Manage your Worq Spaces, add new listings, and jump straight into live occupancy, check-in, and seat maps.',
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
 * Host Spaces management page at /host/spaces (STORY-05, STORY-17, D-031, D-100):
 * Dedicated Space portfolio with status tabs, single-click workspace rows,
 * notice feedback, and the Add a Space creation wizard.
 */
export default async function HostSpacesPage({
  searchParams,
}: PageProps<'/host/spaces'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login?returnUrl=%2Fhost%2Fspaces')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  const canCreate = profile?.role === 'host'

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

  return (
    <section
      id="spaces"
      className="section wq-hs-section wq-hs-section--spaces wrap-anywhere"
      data-standalone="true"
      data-empty={!hasSpaces ? 'true' : undefined}
      aria-labelledby="your-spaces-heading"
    >
      <div className="wrap wq-hs-section__wrap">
        {notice ? <HostNoticeBanner key={notice} notice={notice} /> : null}

        <div className="wq-hs-section-head">
          <h1 id="your-spaces-heading" className="wq-hs-section-title">
            Your Spaces
          </h1>

          <div className="wq-hs-header__actions">
            {spaces && spaces.length > 0 ? (
              <span className="font-mono text-[13px] font-medium text-[#3c4d41] tabular-nums">
                {spaces.length === 1 ? '1 Space' : `${spaces.length} Spaces`}
              </span>
            ) : null}

            {canCreate ? (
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
            emptyAction={
              canCreate ? (
                <CreateSpaceWizardDialog
                  curatedTags={curatedTags}
                  triggerLabel="Add a Space"
                  triggerVariant="default"
                />
              ) : null
            }
          />
        )}
      </div>
    </section>
  )
}
