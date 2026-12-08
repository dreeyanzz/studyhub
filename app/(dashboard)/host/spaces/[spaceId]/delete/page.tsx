import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Camera,
  Grid2x2,
  Pencil,
  Tag,
} from 'lucide-react'

import { DeleteSpaceForm } from '@/app/(dashboard)/host/_components/delete-space-form'
import {
  HostMotionStack,
  HostMotionTile,
} from '@/app/(dashboard)/host/_components/host-motion'
import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSpaceCoverUrl } from '@/lib/data/space-cover'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceWorkspaceHeader } from '../_components/space-workspace-header'

export const metadata: Metadata = {
  title: 'Delete Space',
  description:
    'Review linked zones, units, photos, and tags before permanently deleting your Worq Space.',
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
 * Confirm deleting one of the signed-in Host's own Spaces (STORY-05 design §1.4 and
 * §3.4, STORY-17). Opening this page only reads; a link, a prefetch or a crawler can
 * never delete anything. A malformed id, a missing Space and another Host's Space all
 * get the same not-found page.
 */
export default async function DeleteSpacePage({
  params,
}: PageProps<'/host/spaces/[spaceId]/delete'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, address, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  // Read-only impact summary so the Host sees exactly what belongs to this Space.
  const [zonesRes, unitsRes, photosRes, coverUrl] = await Promise.all([
    supabase
      .from('zones')
      .select('id', { count: 'exact', head: true })
      .eq('space_id', space.id),
    supabase
      .from('units')
      .select('id', { count: 'exact', head: true })
      .eq('space_id', space.id),
    supabase.storage.from('space-photos').list(space.id, { limit: 100 }),
    getSpaceCoverUrl(supabase, space.id),
  ])

  const zoneCount = zonesRes.count ?? 0
  const unitCount = unitsRes.count ?? 0
  const photoCount = (photosRes.data ?? []).filter(
    (file) => Boolean(file.name) && !file.name.startsWith('.'),
  ).length
  const status = statusBadges[space.status]

  return (
    <section
      id="delete-overview"
      className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
      data-enter
      aria-labelledby="delete-page-title"
    >
      <div className="wrap wq-op-hero__wrap">
        <SpaceWorkspaceHeader
          spaceId={space.id}
          spaceName={space.name}
          coverUrl={coverUrl}
          crumb="Delete Space"
          current="delete"
          titleId="delete-page-title"
          title="Delete Space"
          badge={
            <span className="wq-hs-status" data-tone={statusTone(space.status)}>
              <span className="wq-hs-status-dot" aria-hidden="true" />
              <span>{status.label}</span>
            </span>
          }
          lead={
            <>
              {space.name} · {zoneCount} {zoneCount === 1 ? 'zone' : 'zones'}, {unitCount}{' '}
              mapped {unitCount === 1 ? 'unit' : 'units'}, and {photoCount} gallery{' '}
              {photoCount === 1 ? 'photo' : 'photos'} linked. Opening this page changes
              nothing on its own.
            </>
          }
          actions={
            <>
              <Link
                href={`/host/spaces/${space.id}/edit`}
                className="wq-hs-btn wq-hs-btn--outline"
              >
                <Pencil className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <span>Edit details</span>
              </Link>
              <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span>Back to Spaces</span>
              </Link>
            </>
          }
        />

        <div id="delete-workspace" className="grid gap-4">
          <div className="wq-hs-section-head">
            <div className="space-y-1">
              <h2 id="delete-workspace-heading" className="wq-hs-section-title">
                Permanent Space removal
              </h2>
              <p className="text-[16px] text-pretty text-[#3c4d41]">
                Deleting a Space clears its listing, seat map, uploaded images, and tags
                permanently.
              </p>
            </div>
          </div>

          <HostMotionStack className="wq-st-split-7-5">
            {/* Left: Structured Permanent Removal Manifest */}
            <HostMotionTile className="card wq-hs-panel flex h-full flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-6">
              <div data-ui="delete-removal-manifest" className="space-y-4">
                <div>
                  <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                    What gets permanently removed
                  </h3>
                  <p className="mt-0.5 text-[15px] text-[#3c4d41]">
                    These items cannot be recovered once deletion completes.
                  </p>
                </div>

                <ul className="grid gap-3.5 text-[15px] leading-snug text-[#173c2d]">
                  <li className="flex items-start gap-3">
                    <Building2
                      className="mt-0.5 size-4.5 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[#173c2d]">
                        Space listing and schedule
                      </p>
                      <p className="text-[14px] text-[#3c4d41]">
                        {space.name} ({space.address}), daily hours, pricing tier, and map
                        pin.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3">
                    <Grid2x2
                      className="mt-0.5 size-4.5 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[#173c2d]">
                        Seat map layout ({zoneCount} {zoneCount === 1 ? 'zone' : 'zones'},{' '}
                        {unitCount} {unitCount === 1 ? 'unit' : 'units'})
                      </p>
                      <p className="text-[14px] text-[#3c4d41]">
                        Every configured zone, seat, standing desk, and private room on
                        the snap grid.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3">
                    <Camera
                      className="mt-0.5 size-4.5 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[#173c2d]">
                        Profile picture and {photoCount}{' '}
                        {photoCount === 1 ? 'gallery photo' : 'gallery photos'}
                      </p>
                      <p className="text-[14px] text-[#3c4d41]">
                        Removed from public storage buckets before the Space record is
                        erased.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3">
                    <Tag
                      className="mt-0.5 size-4.5 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-[#173c2d]">
                        Curated and custom tags
                      </p>
                      <p className="text-[14px] text-[#3c4d41]">
                        All discovery filter tags and display-only tags linked to this
                        Space.
                      </p>
                    </div>
                  </li>
                </ul>
              </div>

              <div className="rounded-[12px] border border-[#215c3f]/22 bg-[#eff4e8] px-4 py-3 text-[14px] text-[#173c2d]">
                <p>
                  <strong className="font-semibold">Active hold safeguard:</strong> If any
                  unit currently has an active Seeker hold, deletion is refused until the
                  hold ends in the occupancy console.
                </p>
                <Link
                  href={`/host/spaces/${space.id}/occupancy`}
                  className="mt-1 inline-flex min-h-12 min-w-12 items-center font-semibold text-[#215c3f] underline underline-offset-4 hover:text-[#184730]"
                >
                  Occupancy console
                </Link>
              </div>
            </HostMotionTile>

            {/* Right: Deliberate Confirmation Panel + Deletion Cascade Visual */}
            <HostMotionTile className="card flex h-full flex-col justify-between gap-4 rounded-[20px] border border-[#ad2929]/38 bg-white p-4 sm:gap-5 sm:p-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#ad2929]/30 bg-[#fdf3f2] text-[#7a1a12]"
                  >
                    <AlertTriangle className="size-5" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#7a1a12]">
                      Confirm deletion
                    </h3>
                    <p className="text-[15px] text-[#3c4d41]">
                      This action runs immediately and cannot be undone.
                    </p>
                  </div>
                </div>

                <div
                  data-ui="delete-scope-summary"
                  className="rounded-[14px] border border-[#ad2929]/25 bg-[#fdf3f2] px-4 py-3 text-[14px] leading-relaxed text-[#7a1a12]"
                >
                  <p className="font-semibold">
                    Removing this Space permanently deletes:
                  </p>
                  <p className="mt-1 tabular-nums">
                    {zoneCount} {zoneCount === 1 ? 'zone' : 'zones'} · {unitCount}{' '}
                    {unitCount === 1 ? 'unit' : 'units'} · {photoCount}{' '}
                    {photoCount === 1 ? 'gallery photo' : 'gallery photos'} + profile
                    photo and tags
                  </p>
                </div>

                <p className="text-[16px] leading-relaxed wrap-anywhere text-[#173c2d]">
                  You&apos;re about to permanently delete <strong>{space.name}</strong>.
                  This can&apos;t be undone.
                </p>
              </div>

              <DeleteSpaceForm spaceId={space.id} />
            </HostMotionTile>
          </HostMotionStack>
        </div>
      </div>
    </section>
  )
}
