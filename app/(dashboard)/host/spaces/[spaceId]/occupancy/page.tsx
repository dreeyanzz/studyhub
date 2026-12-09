import type { Metadata, Viewport } from 'next'
import { notFound, redirect } from 'next/navigation'

import { getHostOccupiedSessions, getSpacePackages } from '@/lib/data/packages'
import { getSeatMap } from '@/lib/data/seat-map'
import { getSpaceCoverUrl } from '@/lib/data/space-cover'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { PendingVerificationGate } from '../_components/pending-verification-gate'
import { OccupancyHeader } from './_components/occupancy-header'
import { OccupancyView } from './_components/occupancy-view'

export const metadata: Metadata = {
  title: 'Space Occupancy',
  description:
    'Monitor and update live seat states, active Seeker holds, and wait-window timers across your Worq Space.',
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * Server Component page for Host live occupancy control (STORY-12 design §3, STORY-17, FR-3.2, D-051).
 *
 * Checks authenticated Host session and loads the owner-scoped Space and seat map.
 * Unauthorized visitors or requests for non-existent spaces receive a 404 notFound().
 */
export default async function OccupancyPage({
  params,
}: {
  params: Promise<{ spaceId: string }>
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?returnUrl=%2Fhost')
  }

  const { spaceId: rawSpaceId } = await params
  const spaceId = spaceIdSchema.safeParse(rawSpaceId)
  if (!spaceId.success) {
    notFound()
  }

  // Owner-scoped query so another Host or an Administrator cannot open this Space here (N13)
  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()

  if (!space) {
    notFound()
  }

  const [zones, coverUrl, occupiedSessions, packagesOverview] = await Promise.all([
    getSeatMap(supabase, space.id),
    getSpaceCoverUrl(supabase, space.id),
    space.status === 'verified'
      ? getHostOccupiedSessions(supabase, space.id).catch(() => ({}))
      : Promise.resolve({}),
    getSpacePackages(supabase, space.id).catch(() => ({
      overtimeRatePhp: 50,
      allowsOpenTime: false,
      openTimeRatePhp: null,
      packages: [],
    })),
  ])

  return (
    <section
      id="occupancy-overview"
      className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
      data-enter
      aria-labelledby="occupancy-page-title"
    >
      <div className="wrap wq-op-hero__wrap">
        <OccupancyHeader space={space} zones={zones} coverUrl={coverUrl} />
        <h2 className="sr-only">Live occupancy console</h2>
        {space.status && space.status !== 'verified' ? (
          <PendingVerificationGate
            spaceId={space.id}
            spaceName={space.name}
            status={space.status}
            featureLabel="Occupancy"
          />
        ) : (
          <OccupancyView
            space={space}
            initialZones={zones}
            occupiedSessions={occupiedSessions}
            packages={packagesOverview.packages}
            overtimeRatePhp={packagesOverview.overtimeRatePhp}
            allowsOpenTime={packagesOverview.allowsOpenTime}
            openTimeRatePhp={packagesOverview.openTimeRatePhp}
          />
        )}
      </div>
    </section>
  )
}
