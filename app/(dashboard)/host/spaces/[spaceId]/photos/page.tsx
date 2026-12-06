// STORY-11, TSK-11.2: Host photo management page (D-010, D-055, D-063).
// Owner-scoped route allowing hosts to upload and delete photos for their Space.

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { getSpaceAvatarPublicUrl, isMissingAvatarColumnError } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceSubNav } from '../_components/space-sub-nav'
import { ConfirmPhotoRemoval } from './_components/confirm-photo-removal'
import { PhotoGrid, type PhotoItem } from './_components/photo-grid'
import { PhotoUploadForm } from './_components/photo-upload-form'
import { SpaceAvatarCard } from './_components/space-avatar-card'

export const metadata: Metadata = {
  title: 'Space Photos',
}

interface PageProps {
  params: Promise<{ spaceId: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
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

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
              {/* A 48 x 48 px target, not just the text (SRS §3.2.2, #376). */}
              <Link
                href="/host"
                className="inline-flex min-h-12 min-w-12 items-center underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                Your Spaces
              </Link>
              <span aria-hidden="true" className="ml-1">
                /
              </span>
            </li>
            <li className="wrap-anywhere text-foreground/80">
              {space.name}
              <span aria-hidden="true" className="ml-1 text-muted-foreground">
                /
              </span>
            </li>
            <li aria-current="page" className="font-medium text-foreground">
              Space Photos
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
                Space Photos
              </h1>
              <Badge
                variant={status.variant}
                className="rounded-md px-2 py-0.5 text-xs font-medium"
              >
                {status.label}
              </Badge>
            </div>
            <p className="text-sm wrap-anywhere text-muted-foreground">{space.name}</p>
          </div>

          <Link
            href="/host"
            // Wraps at 200% text, so the page never scrolls sideways at 360 px (§3).
            // cn() lets these win over the button's shrink-0 and whitespace-nowrap.
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 max-w-full min-w-12 shrink rounded-lg border-foreground/15 bg-card px-4 py-2 text-sm font-medium whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
            )}
          >
            <ArrowLeft className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
            Back to Spaces
          </Link>
        </div>
      </div>

      <SpaceSubNav spaceId={space.id} current="photos" />

      <div className="max-w-4xl space-y-6">
        <SpaceAvatarCard
          spaceId={space.id}
          spaceName={space.name}
          initialAvatarUrl={avatarUrl}
        />

        <section
          aria-labelledby="venue-gallery-heading"
          className="space-y-5 rounded-[20px] border border-foreground/11 bg-card p-[12px] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)] sm:p-8"
        >
          <div className="space-y-1 border-b border-foreground/10 pb-4">
            <h2
              id="venue-gallery-heading"
              className="font-heading text-lg font-medium tracking-[-0.02em] text-foreground sm:text-xl"
            >
              Venue gallery photos
            </h2>
            <p className="text-sm text-muted-foreground">
              Interior and workspace photos shown on your public Space profile and
              discovery cards.
            </p>
          </div>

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

          <PhotoUploadForm spaceId={space.id} />

          <PhotoGrid spaceId={space.id} spaceName={space.name} photos={photos} />
        </section>
      </div>
    </div>
  )
}
