import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { getCuratedTagsCatalog, getHostPortalAnalytics } from '@/lib/data/host-analytics'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'

import { CreateSpaceWizardDialog } from './_components/create-space-wizard-dialog'
import { HostAnalyticsPanel } from './_components/host-analytics-panel'
import { SpaceList, type SpaceSetupStatus } from './_components/space-list'

export const metadata: Metadata = { title: 'Manage Spaces' }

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
 * The Host portal home (STORY-05, STORY-17):
 * Displays live Host study-hub analytics & raw telemetry up front alongside clearly
 * segregated Verified vs Pending Verification Spaces. Creating a new Space opens
 * cleanly inside the floating 5-step wizard modal.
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
    <div className="space-y-8 wrap-anywhere">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-6">
        <div className="min-w-0 space-y-1.5">
          <p className="inline-block rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-accent-foreground">
            Host Portal
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-[-0.03em] wrap-anywhere text-foreground sm:text-4xl">
            Manage Spaces
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Track occupancy and manage your Spaces.
          </p>
        </div>

        {canCreate ? (
          <CreateSpaceWizardDialog curatedTags={curatedTags} triggerVariant="brass" />
        ) : null}
      </div>

      {notice ? (
        <Alert role="status" className="rounded-2xl border-primary/30 bg-card shadow-xs">
          <AlertTitle className="font-semibold text-foreground">{notice}</AlertTitle>
        </Alert>
      ) : null}

      {hasSpaces ? <HostAnalyticsPanel analytics={analytics} /> : null}

      <section aria-labelledby="your-spaces-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
              Your Portfolio
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <h2
                id="your-spaces-heading"
                className="font-heading text-2xl font-bold tracking-tight text-foreground"
              >
                Your Spaces
              </h2>
              {spaces && spaces.length > 0 ? (
                <span className="font-mono text-xs font-medium text-muted-foreground">
                  {spaces.length === 1 ? '1 Space' : `${spaces.length} Spaces`}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {error || !spaces ? (
          <Alert variant="destructive" className="rounded-2xl shadow-xs">
            <AlertDescription>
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
      </section>
    </div>
  )
}
