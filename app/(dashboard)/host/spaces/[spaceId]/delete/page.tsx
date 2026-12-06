import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Camera,
  Grid2x2,
  Layers,
  Pencil,
  ShieldCheck,
  Tag,
} from 'lucide-react'

import { DeleteSpaceForm } from '@/app/(dashboard)/host/_components/delete-space-form'
import {
  HostMotionStack,
  HostMotionTile,
} from '@/app/(dashboard)/host/_components/host-motion'
import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
import { SpaceSubNav } from '../_components/space-sub-nav'

export const metadata: Metadata = {
  title: 'Delete Space',
  description:
    'Review linked zones, units, photos, and tags before permanently deleting your Worq Space.',
  openGraph: {
    title: 'Delete Space — Worq',
    description:
      'Review linked zones, units, photos, and tags before permanently deleting your Worq Space.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Delete Space — Worq',
    description:
      'Review linked zones, units, photos, and tags before permanently deleting your Worq Space.',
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
  const [zonesRes, unitsRes, photosRes] = await Promise.all([
    supabase
      .from('zones')
      .select('id', { count: 'exact', head: true })
      .eq('space_id', space.id),
    supabase
      .from('units')
      .select('id', { count: 'exact', head: true })
      .eq('space_id', space.id),
    supabase.storage.from('space-photos').list(space.id, { limit: 100 }),
  ])

  const zoneCount = zonesRes.count ?? 0
  const unitCount = unitsRes.count ?? 0
  const photoCount = (photosRes.data ?? []).filter(
    (file) => Boolean(file.name) && !file.name.startsWith('.'),
  ).length
  const status = statusBadges[space.status]
  const totalLinked = Math.max(1, zoneCount + unitCount + photoCount)

  return (
    <>
      <section
        id="delete-overview"
        className="hero wq-op-hero wq-st-hero wrap-anywhere"
        data-enter
        aria-labelledby="delete-page-title"
      >
        <div className="wrap wq-op-hero__wrap">
          <div className="hero-text grid gap-3.5">
            <nav aria-label="Breadcrumb">
              <ol className="wq-op-crumb">
                <li>
                  <Link href="/host/spaces" className="wq-op-crumb__link">
                    Your Spaces
                  </Link>
                  <span aria-hidden="true"> /</span>
                </li>
                <li className="wrap-anywhere">{space.name}</li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="font-medium text-[#7a1a12]">
                  Delete Space
                </li>
              </ol>
            </nav>

            <div className="wq-hs-header">
              <div className="wq-hs-header__main">
                <p className="wq-hs-kicker">Space settings · Danger zone</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 id="delete-page-title" className="wq-hs-title">
                    Delete Space
                  </h1>
                  <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                    <span className="wq-hs-status-dot" aria-hidden="true" />
                    <span>{status.label}</span>
                  </span>
                </div>
                <p className="wq-hs-lead">
                  {space.name} · {zoneCount} {zoneCount === 1 ? 'zone' : 'zones'},{' '}
                  {unitCount} mapped {unitCount === 1 ? 'unit' : 'units'}, and{' '}
                  {photoCount} gallery {photoCount === 1 ? 'photo' : 'photos'} linked.
                  Opening this page changes nothing on its own.
                </p>
              </div>

              <div className="wq-hs-header__actions">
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
              </div>
            </div>

            <div data-ui="delete-impact-summary" className="grid min-w-0 gap-3.5">
              <dl className="wq-hs-kpi-grid" aria-label="Records attached to this Space">
                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Zones</span>
                    <Layers
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={zoneCount} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Seat map sections</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Mapped units</span>
                    <Grid2x2
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={unitCount} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Seats, desks, and rooms</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Gallery photos</span>
                    <Camera
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={photoCount} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Deleted from storage</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Active holds guard</span>
                    <ShieldCheck
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">Protected</dd>
                  <dd className="wq-hs-kpi__meta">Blocks delete during holds</dd>
                </div>
              </dl>

              <div className="wq-hs-panel hidden gap-3 px-4 py-3.5 sm:grid sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="font-mono text-[13px] font-medium text-[#173c2d] tabular-nums">
                    Linked records: {zoneCount} zones · {unitCount} units · {photoCount}{' '}
                    photos
                  </span>
                  <span className="font-mono text-[13px] text-[#7a1a12]">
                    Permanent cascade upon confirmation
                  </span>
                </div>
                <svg
                  viewBox="0 0 480 22"
                  preserveAspectRatio="none"
                  className="h-5.5 w-full overflow-hidden rounded-[8px] bg-[#eff4e8]"
                  role="img"
                  aria-label={`Linked records breakdown: ${zoneCount} zones, ${unitCount} units, ${photoCount} photos`}
                >
                  <rect x="0" y="0" width="480" height="22" rx="8" fill="#eff4e8" />
                  {zoneCount > 0 ? (
                    <rect
                      x="0"
                      y="0"
                      width={(zoneCount / totalLinked) * 480}
                      height="22"
                      fill="#173c2d"
                    />
                  ) : null}
                  {unitCount > 0 ? (
                    <rect
                      x={(zoneCount / totalLinked) * 480}
                      y="0"
                      width={(unitCount / totalLinked) * 480}
                      height="22"
                      fill="#215c3f"
                    />
                  ) : null}
                  {photoCount > 0 ? (
                    <rect
                      x={((zoneCount + unitCount) / totalLinked) * 480}
                      y="0"
                      width={(photoCount / totalLinked) * 480}
                      height="22"
                      fill="#b79248"
                    />
                  ) : null}
                </svg>
              </div>
            </div>

            <SpaceSubNav spaceId={space.id} current="delete" />
          </div>
        </div>
      </section>

      <section
        id="delete-workspace"
        className="section wq-st-section wrap-anywhere"
        aria-labelledby="delete-workspace-heading"
      >
        <div className="wrap wq-st-section__wrap">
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
            <HostMotionTile className="card wq-hs-panel flex h-full flex-col justify-between gap-5 p-6">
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
            <HostMotionTile className="card flex h-full flex-col justify-between gap-5 rounded-[20px] border border-[#ad2929]/38 bg-white p-6">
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
                  data-ui="delete-scope-diagram"
                  className="rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] p-4"
                >
                  <svg
                    viewBox="0 0 360 156"
                    className="h-auto w-full"
                    role="img"
                    aria-label="Deletion cascade diagram: removing this Space checks active holds first, then removes storage photos, seat map units, and tags"
                  >
                    <rect
                      x="110"
                      y="8"
                      width="140"
                      height="36"
                      rx="10"
                      fill="#fdf3f2"
                      stroke="#ad2929"
                      strokeOpacity="0.5"
                    />
                    <text
                      x="180"
                      y="30"
                      textAnchor="middle"
                      fill="#7a1a12"
                      fontSize="13"
                      fontWeight="600"
                    >
                      Delete Space
                    </text>

                    <path
                      d="M180 44 V66 M60 66 H300 M60 66 V86 M180 66 V86 M300 66 V86"
                      stroke="#173c2d"
                      strokeOpacity="0.28"
                      strokeWidth="1.5"
                      fill="none"
                    />

                    <rect
                      x="8"
                      y="86"
                      width="104"
                      height="56"
                      rx="10"
                      fill="#ffffff"
                      stroke="#173c2d"
                      strokeOpacity="0.16"
                    />
                    <text
                      x="60"
                      y="110"
                      textAnchor="middle"
                      fill="#173c2d"
                      fontSize="12"
                      fontWeight="600"
                    >
                      1. Hold check
                    </text>
                    <text x="60" y="128" textAnchor="middle" fill="#3c4d41" fontSize="11">
                      Refuse if active
                    </text>

                    <rect
                      x="128"
                      y="86"
                      width="104"
                      height="56"
                      rx="10"
                      fill="#ffffff"
                      stroke="#173c2d"
                      strokeOpacity="0.16"
                    />
                    <text
                      x="180"
                      y="110"
                      textAnchor="middle"
                      fill="#173c2d"
                      fontSize="12"
                      fontWeight="600"
                    >
                      2. Media files
                    </text>
                    <text
                      x="180"
                      y="128"
                      textAnchor="middle"
                      fill="#3c4d41"
                      fontSize="11"
                    >
                      {photoCount} gallery + avatar
                    </text>

                    <rect
                      x="248"
                      y="86"
                      width="104"
                      height="56"
                      rx="10"
                      fill="#ffffff"
                      stroke="#173c2d"
                      strokeOpacity="0.16"
                    />
                    <text
                      x="300"
                      y="110"
                      textAnchor="middle"
                      fill="#173c2d"
                      fontSize="12"
                      fontWeight="600"
                    >
                      3. Layout &amp; tags
                    </text>
                    <text
                      x="300"
                      y="128"
                      textAnchor="middle"
                      fill="#3c4d41"
                      fontSize="11"
                    >
                      {zoneCount}z · {unitCount}u
                    </text>
                  </svg>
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
      </section>
    </>
  )
}
