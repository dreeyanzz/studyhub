// STORY-11, TSK-11.2, STORY-17: Host photo management page (D-010, D-031, D-055, D-063, D-100).
// Owner-scoped two-zone media manager separating Space profile picture from Space gallery photos.

import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileImage,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { RollingMetric } from '../_components/host-spatial-grid'
import { SpaceSubNav } from '../_components/space-sub-nav'
import { ConfirmPhotoRemoval } from './_components/confirm-photo-removal'
import { PhotoGrid, type PhotoItem } from './_components/photo-grid'
import { PhotoUploadForm } from './_components/photo-upload-form'
import { SpaceAvatarCard } from './_components/space-avatar-card'

export const metadata: Metadata = {
  title: 'Space Photos',
  description:
    'Manage your Worq Space profile picture and interior workspace gallery photos shown to Seekers.',
  openGraph: {
    title: 'Space Photos — Worq',
    description:
      'Manage your Worq Space profile picture and interior workspace gallery photos shown to Seekers.',
    type: 'website',
    images: ['/images/public-landing/share.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Space Photos — Worq',
    description:
      'Manage your Worq Space profile picture and interior workspace gallery photos shown to Seekers.',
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

interface PageProps {
  params: Promise<{ spaceId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function statusTone(status: string): 'verified' | 'pending' | 'attention' | 'neutral' {
  if (status === 'verified') return 'verified'
  if (status === 'pending') return 'pending'
  if (status === 'rejected' || status === 'taken_down') return 'attention'
  return 'neutral'
}

export default async function SpacePhotosPage({ params, searchParams }: PageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?returnUrl=%2Fhost')
  }

  // A malformed id is never sent to Postgres (D-055)
  const spaceIdParsed = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceIdParsed.success) {
    notFound()
  }

  const spaceId = spaceIdParsed.data

  // Owner-scoped check: other hosts or admins receive notFound() (matches STORY-05 & STORY-07)
  let { data: space, error: spaceError } = await supabase
    .from('spaces')
    .select('id, name, status, avatar_path')
    .eq('id', spaceId)
    .eq('host_id', user.id)
    .maybeSingle()

  if (spaceError && isMissingAvatarColumnError(spaceError)) {
    const fallback = await supabase
      .from('spaces')
      .select('id, name, status')
      .eq('id', spaceId)
      .eq('host_id', user.id)
      .maybeSingle()
    space = fallback.data ? { ...fallback.data, avatar_path: null } : null
    spaceError = fallback.error
  }

  if (!space) {
    notFound()
  }

  const avatarUrl = getSpaceAvatarPublicUrl(supabase, space.avatar_path)

  const query = await searchParams
  const removeTarget = typeof query.remove === 'string' ? query.remove : undefined

  // Read existing photos from storage bucket in chronological order
  const { data: storageFiles } = await supabase.storage
    .from('space-photos')
    .list(space.id, {
      sortBy: { column: 'created_at', order: 'asc' },
    })

  const photos: PhotoItem[] = (storageFiles ?? [])
    .filter((f) => f.name && !f.name.startsWith('.'))
    .map((f) => ({
      name: f.name,
      url: supabase.storage.from('space-photos').getPublicUrl(`${space.id}/${f.name}`)
        .data.publicUrl,
      sizeBytes:
        typeof f.metadata?.size === 'number'
          ? f.metadata.size
          : typeof (f as { size?: number }).size === 'number'
            ? (f as { size?: number }).size
            : undefined,
      createdAt: f.created_at ?? undefined,
    }))

  // A name that isn't in this Space's folder is ignored, so a stale link shows the grid.
  const removeIndex = removeTarget ? photos.findIndex((p) => p.name === removeTarget) : -1
  const photoToRemove = removeIndex >= 0 ? photos[removeIndex] : undefined

  const status = statusBadges[space.status]
  const mediaScore = (avatarUrl ? 1 : 0) + Math.min(photos.length, 3)

  return (
    <>
      <section
        id="photos-overview"
        className="hero wq-op-hero wq-st-hero wrap-anywhere"
        data-enter
        aria-labelledby="photos-page-title"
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
                <li aria-current="page" className="font-medium text-[#173c2d]">
                  Space Photos
                </li>
              </ol>
            </nav>

            <div className="wq-hs-header">
              <div className="wq-hs-header__main">
                <p className="wq-hs-kicker">Space media manager</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 id="photos-page-title" className="wq-hs-title">
                    Space Photos
                  </h1>
                  <span className="wq-hs-status" data-tone={statusTone(space.status)}>
                    <span className="wq-hs-status-dot" aria-hidden="true" />
                    <span>{status.label}</span>
                  </span>
                </div>
                <p className="wq-hs-lead">
                  {space.name} · {photos.length} gallery{' '}
                  {photos.length === 1 ? 'photo' : 'photos'} uploaded (5 MB max, up to 10
                  files per batch). Photo updates keep your Verification status intact.
                </p>
              </div>

              <div className="wq-hs-header__actions">
                <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                  <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                  <span>Back to Spaces</span>
                </Link>
                <Link
                  href={`/host/spaces/${space.id}/occupancy`}
                  className="wq-hs-btn wq-hs-btn--primary"
                >
                  <Users className="size-4 shrink-0" aria-hidden="true" />
                  <span>Open occupancy</span>
                </Link>
              </div>
            </div>

            <div data-ui="space-photos-summary" className="grid min-w-0 gap-3.5">
              <dl className="wq-hs-kpi-grid" aria-label="Space media summary">
                <div className="wq-hs-kpi wq-hs-kpi--accent">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Gallery photos</span>
                    <Camera
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={photos.length} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Shown on profile &amp; cards</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Profile picture</span>
                    <Sparkles
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">{avatarUrl ? 'Custom' : 'Monogram'}</dd>
                  <dd className="wq-hs-kpi__meta">Square brand mark</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Max file size</span>
                    <FileImage
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={5} suffix={'\u00a0MB'} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">JPEG, PNG, or WebP</dd>
                </div>

                <div className="wq-hs-kpi">
                  <dt className="wq-hs-kpi__head">
                    <span className="wq-hs-kpi__label">Batch limit</span>
                    <Layers
                      className="size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="wq-hs-kpi__val">
                    <RollingMetric value={10} suffix={'\u00a0files'} />
                  </dd>
                  <dd className="wq-hs-kpi__meta">Per upload session</dd>
                </div>
              </dl>

              <div className="wq-hs-panel grid gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <span className="font-mono text-[13px] font-medium text-[#173c2d] tabular-nums">
                    Recommended media coverage: {mediaScore} / 4 slots
                  </span>
                  <span className="hidden font-mono text-[13px] text-[#3c4d41] sm:inline">
                    1 square brand mark · 3+ interior workspace shots
                  </span>
                </div>
                <svg
                  viewBox="0 0 480 22"
                  preserveAspectRatio="none"
                  className="h-5.5 w-full overflow-hidden rounded-[8px] bg-[#eff4e8]"
                  role="img"
                  aria-label={`${mediaScore} of 4 recommended media slots filled`}
                >
                  <rect x="0" y="0" width="480" height="22" rx="8" fill="#eff4e8" />
                  {mediaScore > 0 ? (
                    <rect
                      x="0"
                      y="0"
                      width={(mediaScore / 4) * 480}
                      height="22"
                      rx="8"
                      fill="#215c3f"
                    />
                  ) : null}
                </svg>
              </div>
            </div>

            <SpaceSubNav spaceId={space.id} current="photos" />
          </div>
        </div>
      </section>

      {/* Zone 1: Space Profile Picture (compact square brand mark) */}
      <section
        id="space-avatar-zone"
        className="section wq-st-section wrap-anywhere"
        aria-labelledby="space-avatar-heading"
      >
        <div className="wrap wq-st-section__wrap">
          <SpaceAvatarCard
            spaceId={space.id}
            spaceName={space.name}
            initialAvatarUrl={avatarUrl}
          />
        </div>
      </section>

      {/* Zone 2A: Gallery Photo Uploader */}
      <section
        id="photo-upload-zone"
        className="section wq-st-section wq-st-section--ground wrap-anywhere"
        aria-labelledby="photo-upload-heading"
      >
        <div className="wrap wq-st-section__wrap">
          <PhotoUploadForm
            spaceId={space.id}
            sidePanel={
              <aside className="card wq-hs-panel flex h-full flex-col justify-between gap-5 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                      What Seekers look for
                    </h3>
                    <p className="text-[15px] text-[#3c4d41]">
                      Clear interior shots help Seekers pick the right desk before placing
                      a hold.
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#215c3f]/22 bg-[#eff4e8] text-[#215c3f]"
                  >
                    <ImageIcon className="size-4.5" />
                  </span>
                </div>

                <div
                  data-ui="photo-framing-guide"
                  className="rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] p-4"
                >
                  <svg
                    viewBox="0 0 360 112"
                    className="h-auto w-full"
                    role="img"
                    aria-label="Three recommended landscape workspace photo framings: seating floor, desk power outlets, and front-desk entrance"
                  >
                    <rect
                      x="0"
                      y="0"
                      width="110"
                      height="112"
                      rx="10"
                      fill="#ffffff"
                      stroke="#173c2d"
                      strokeOpacity="0.16"
                    />
                    <rect x="10" y="10" width="90" height="58" rx="6" fill="#e3efd6" />
                    <rect x="20" y="34" width="32" height="22" rx="4" fill="#215c3f" />
                    <rect x="58" y="34" width="32" height="22" rx="4" fill="#215c3f" />
                    <rect x="10" y="78" width="64" height="8" rx="4" fill="#173c2d" />
                    <rect
                      x="10"
                      y="92"
                      width="42"
                      height="6"
                      rx="3"
                      fill="#3c4d41"
                      fillOpacity="0.45"
                    />

                    <rect
                      x="125"
                      y="0"
                      width="110"
                      height="112"
                      rx="10"
                      fill="#ffffff"
                      stroke="#173c2d"
                      strokeOpacity="0.16"
                    />
                    <rect x="135" y="10" width="90" height="58" rx="6" fill="#faf3de" />
                    <rect
                      x="152"
                      y="24"
                      width="56"
                      height="30"
                      rx="5"
                      fill="#b79248"
                      fillOpacity="0.45"
                    />
                    <circle cx="170" cy="39" r="5" fill="#173c2d" />
                    <circle cx="190" cy="39" r="5" fill="#173c2d" />
                    <rect x="135" y="78" width="70" height="8" rx="4" fill="#173c2d" />
                    <rect
                      x="135"
                      y="92"
                      width="48"
                      height="6"
                      rx="3"
                      fill="#3c4d41"
                      fillOpacity="0.45"
                    />

                    <rect
                      x="250"
                      y="0"
                      width="110"
                      height="112"
                      rx="10"
                      fill="#ffffff"
                      stroke="#173c2d"
                      strokeOpacity="0.16"
                    />
                    <rect x="260" y="10" width="90" height="58" rx="6" fill="#edf4f9" />
                    <rect
                      x="278"
                      y="22"
                      width="54"
                      height="46"
                      rx="4"
                      fill="#4c7499"
                      fillOpacity="0.35"
                    />
                    <rect x="294" y="34" width="22" height="34" rx="2" fill="#1b3753" />
                    <rect x="260" y="78" width="60" height="8" rx="4" fill="#173c2d" />
                    <rect
                      x="260"
                      y="92"
                      width="46"
                      height="6"
                      rx="3"
                      fill="#3c4d41"
                      fillOpacity="0.45"
                    />
                  </svg>
                </div>

                <ul className="grid gap-3 text-[15px] leading-snug text-[#173c2d]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <span>Wide angle of study desks, lighting, and seating layout.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <span>
                      Close view of power outlets, standing desks, or private rooms.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <span>
                      Daylight entrance or front-desk counter so arriving Seekers
                      recognize the door.
                    </span>
                  </li>
                </ul>
              </aside>
            }
          />
        </div>
      </section>

      {/* Zone 2B: Uploaded Gallery Grid & Removal Confirmation */}
      <section
        id="photo-gallery-zone"
        className={`section wq-st-section ${photos.length > 3 ? 'wq-st-section--2h' : ''} wrap-anywhere`}
        aria-label="Uploaded gallery photos"
      >
        <div className="wrap wq-st-section__wrap">
          {photoToRemove && (
            <ConfirmPhotoRemoval
              spaceId={space.id}
              spaceName={space.name}
              fileName={photoToRemove.name}
              photoUrl={photoToRemove.url}
              position={removeIndex + 1}
              total={photos.length}
            />
          )}

          <PhotoGrid spaceId={space.id} spaceName={space.name} photos={photos} />
        </div>
      </section>
    </>
  )
}
