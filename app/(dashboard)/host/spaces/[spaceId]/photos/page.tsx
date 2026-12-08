// STORY-11, TSK-11.2, STORY-17: Host photo management page (D-010, D-031, D-055, D-063, D-100).
// Owner-scoped two-zone media manager separating Space profile picture from Space gallery photos.

import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Image as ImageIcon } from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceWorkspaceHeader } from '../_components/space-workspace-header'
import { ConfirmPhotoRemoval } from './_components/confirm-photo-removal'
import { PhotoGrid, type PhotoItem } from './_components/photo-grid'
import { PhotoUploadForm } from './_components/photo-upload-form'
import { SpaceAvatarCard } from './_components/space-avatar-card'

export const metadata: Metadata = {
  title: 'Space Photos',
  description:
    'Manage your Worq Space profile picture and interior workspace gallery photos shown to Seekers.',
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

  // One workspace (Luke's #496 order): header and section links, then the profile picture card and
  // the upload box straight away, then the gallery. The media tiles and coverage bar are gone.
  return (
    <section
      id="photos-overview"
      className="hero wq-op-hero wq-op-hero--workspace wrap-anywhere"
      data-enter
      aria-labelledby="photos-page-title"
    >
      <div className="wrap wq-op-hero__wrap">
        <SpaceWorkspaceHeader
          spaceId={space.id}
          spaceName={space.name}
          coverUrl={photos[0]?.url ?? null}
          crumb="Space Photos"
          current="photos"
          titleId="photos-page-title"
          title="Space Photos"
          badge={
            <span className="wq-hs-status" data-tone={statusTone(space.status)}>
              <span className="wq-hs-status-dot" aria-hidden="true" />
              <span>{status.label}</span>
            </span>
          }
          lead={
            <>
              {space.name} · {photos.length} gallery{' '}
              {photos.length === 1 ? 'photo' : 'photos'} uploaded (5 MB max, up to 10
              files per batch). Photo updates keep your Verification status intact.
            </>
          }
          actions={
            <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>Back to Spaces</span>
            </Link>
          }
        />

        <div className="grid gap-6 sm:gap-10">
          <div id="space-avatar-zone">
            <SpaceAvatarCard
              spaceId={space.id}
              spaceName={space.name}
              initialAvatarUrl={avatarUrl}
            />
          </div>

          <div id="photo-upload-zone" className="scroll-mt-24">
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
                        Clear interior shots help Seekers pick the right desk before
                        placing a hold.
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
                      <span>
                        Wide angle of study desks, lighting, and seating layout.
                      </span>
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

          <div id="photo-gallery-zone" aria-label="Uploaded gallery photos">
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
        </div>
      </div>
    </section>
  )
}
