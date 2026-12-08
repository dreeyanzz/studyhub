import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { SpaceForm } from '@/app/(dashboard)/host/_components/space-form'
import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { updateSpace } from '@/app/(dashboard)/host/actions'
import { getSpaceCoverUrl } from '@/lib/data/space-cover'
import { formatOpeningHours } from '@/lib/space/format'
import { createClient } from '@/lib/supabase/server'
import { parseIntervalToMinutes } from '@/lib/validation/reservation'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceWorkspaceHeader } from '../_components/space-workspace-header'

export const metadata: Metadata = {
  title: 'Edit Space',
  description:
    'Update your Worq Space identity, daily operating hours, wait window limit, pricing tier, and map pin.',
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

function statusTone(status: string): 'verified' | 'pending' | 'attention' | 'neutral' {
  if (status === 'verified') return 'verified'
  if (status === 'pending') return 'pending'
  if (status === 'rejected' || status === 'taken_down') return 'attention'
  return 'neutral'
}

/**
 * Edit one of the signed-in Host's own Spaces (STORY-05 design §1.3 and §3.1, STORY-17).
 * A malformed id, a missing Space and another Host's Space all get the same not-found
 * page, so the page never confirms that someone else's Space exists.
 */
export default async function EditSpacePage({
  params,
}: PageProps<'/host/spaces/[spaceId]/edit'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  // Owner-scoped as well as by RLS, so one Host cannot open another Host's Space
  // here either.
  const { data: space } = await supabase
    .from('spaces')
    .select(
      'id, name, description, address, opens_at, closes_at, max_wait_window, latitude, longitude, price_tier, status',
    )
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const status = statusBadges[space.status]
  const waitMinutes = parseIntervalToMinutes(space.max_wait_window)
  const hoursLabel = formatOpeningHours(space.opens_at, space.closes_at)
  const coverUrl = await getSpaceCoverUrl(supabase, space.id)

  // One workspace (Luke's #496 order): header and section links, then the form in the first screen.
  // The configuration tiles and the "Profile fields configured" bar are gone.
  return (
    <section
      id="edit-overview"
      className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
      data-enter
      aria-labelledby="edit-page-title"
    >
      <div className="wrap wq-op-hero__wrap">
        <SpaceWorkspaceHeader
          spaceId={space.id}
          spaceName={space.name}
          coverUrl={coverUrl}
          crumb="Edit details"
          current="edit"
          titleId="edit-page-title"
          title="Edit Space"
          badge={
            <span className="wq-hs-status" data-tone={statusTone(space.status)}>
              <span className="wq-hs-status-dot" aria-hidden="true" />
              <span>{status.label}</span>
            </span>
          }
          lead={
            // V6 and V4 (STORY-20 design §3, D-079). The form also warns before such a save,
            // and this line says it even without JavaScript.
            <>
              {space.name} ·{' '}
              {hoursLabel.startsWith('Open') ? hoursLabel : `Open ${hoursLabel}`} with a{' '}
              {waitMinutes} min wait window.{' '}
              {space.status === 'verified'
                ? "Changing this Space's name, address, or map pin sends it back to Pending verification. Other edits keep it Verified."
                : "Saving changes doesn't change its Verification status."}
            </>
          }
          actions={
            <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>Back to Spaces</span>
            </Link>
          }
        />

        <h2 id="edit-workspace-heading" className="sr-only">
          Space details, schedule, and location pin
        </h2>
        <SpaceForm
          mode="edit"
          action={updateSpace}
          spaceId={space.id}
          spaceStatus={space.status}
          initialValues={{
            name: space.name,
            description: space.description ?? '',
            address: space.address,
            // Postgres returns HH:mm:ss, and a time input takes HH:mm.
            opensAt: space.opens_at.slice(0, 5),
            closesAt: space.closes_at.slice(0, 5),
            maxWaitWindowMinutes: String(waitMinutes),
            // A Space with no pin shows two empty fields (STORY-08 design §3).
            latitude: space.latitude === null ? '' : String(space.latitude),
            longitude: space.longitude === null ? '' : String(space.longitude),
            priceTier: space.price_tier,
          }}
        />
      </div>
    </section>
  )
}
