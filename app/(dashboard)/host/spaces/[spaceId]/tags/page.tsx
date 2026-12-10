import type { Metadata, Viewport } from 'next'
import { notFound, redirect } from 'next/navigation'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { TagForm } from './_components/tag-form'

export const metadata: Metadata = {
  title: 'Amenities & Tags',
  description:
    'Configure curated discovery filter tags and display-only custom tags for your Worq Space.',
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * The Host's tagging page: step H8 of the Host setup journey (STORY-08 design §3,
 * STORY-17, D-006). A malformed id, a missing Space and another Host's Space all get
 * the same not-found page, as on the edit page (STORY-05 design §1.3).
 */
export default async function SpaceTagsPage({
  params,
}: PageProps<'/host/spaces/[spaceId]/tags'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (STORY-05 design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  // Owner-scoped as well as by RLS, so one Host cannot open another Host's Space
  // here either.
  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const [catalogResult, curatedResult, customResult] = await Promise.all([
    supabase
      .from('curated_tags')
      .select('id, category, label, description')
      .order('category')
      .order('display_order'),
    supabase.from('space_curated_tags').select('tag_id').eq('space_id', space.id),
    supabase
      .from('space_custom_tags')
      .select('name')
      .eq('space_id', space.id)
      .order('created_at'),
  ])
  const loadFailed =
    Boolean(catalogResult.error || curatedResult.error || customResult.error) ||
    !catalogResult.data

  const curatedIds = (curatedResult.data ?? []).map((row) => row.tag_id)
  const customNames = (customResult.data ?? []).map((row) => row.name)

  return (
    <section id="tags-overview" aria-labelledby="tags-page-title">
      <div className="wq-hs-section-head mb-4">
        <div className="space-y-1">
          <h2 id="tags-page-title" className="wq-hs-section-title">
            Amenities &amp; Tags
          </h2>
          <p className="text-[15px] text-pretty text-[#3c4d41]">
            {curatedIds.length} curated filters across 4 categories and{' '}
            {customNames.length} of 10 custom tags. Saving tags doesn&apos;t change your
            Space&apos;s Verification status.
          </p>
        </div>
      </div>

      <div id="tags-workspace">
        {loadFailed ? (
          // Never the raw Supabase error (STORY-05 design §4.2).
          <Alert
            variant="destructive"
            className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
          >
            <AlertDescription className="text-[15px] font-medium text-[#7a1a12]">
              We could not load this Space&apos;s tags. Refresh the page to try again.
            </AlertDescription>
          </Alert>
        ) : (
          <TagForm
            spaceId={space.id}
            catalog={catalogResult.data ?? []}
            initialCuratedTagIds={curatedIds}
            initialCustomTagNames={customNames}
          />
        )}
      </div>
    </section>
  )
}
