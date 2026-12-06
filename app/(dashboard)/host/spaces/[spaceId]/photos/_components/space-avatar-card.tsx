'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, ImagePlus, Loader2, Trash2 } from 'lucide-react'

import { SpaceAvatar } from '@/components/space/space-avatar'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { SPACE_AVATARS_BUCKET } from '@/lib/space/avatar'
import { createClient } from '@/lib/supabase/client'
import {
  ALLOWED_PHOTO_MIME_TYPES,
  MAX_PHOTO_FILE_SIZE,
} from '@/lib/validation/space-photos'

import {
  createSpaceAvatarUploadUrl,
  removeSpaceAvatar,
  saveSpaceAvatar,
} from '../actions'

interface SpaceAvatarCardProps {
  spaceId: string
  spaceName: string
  initialAvatarUrl: string | null
}

const AVATAR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 30,
  mass: 0.85,
}

/**
 * Dedicated Space Profile Picture / Logo manager on `/host/spaces/[spaceId]/photos`.
 * Completely separate from venue gallery photos (`space-photos`): uploads into
 * `space-avatars` and persists `public.spaces.avatar_path`.
 */
export function SpaceAvatarCard({
  spaceId,
  spaceName,
  initialAvatarUrl,
}: SpaceAvatarCardProps) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const shouldReduce = useReducedMotion()

  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl)
  const [busy, setBusy] = useState<'upload' | 'remove' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return

    setError(null)
    setNotice(null)

    if (!(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(file.type)) {
      setError('Profile picture must be a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size <= 0 || file.size > MAX_PHOTO_FILE_SIZE) {
      setError('Profile picture must be 5 MB or smaller.')
      return
    }

    setBusy('upload')
    try {
      const signedRes = await createSpaceAvatarUploadUrl({
        spaceId,
        file: { name: file.name, size: file.size, type: file.type },
      })

      if (!signedRes.success || !signedRes.data?.upload) {
        setError(signedRes.formError ?? 'Could not prepare profile picture upload.')
        return
      }

      const { path, token } = signedRes.data.upload
      const supabase = createClient()
      const { error: uploadError } = await supabase.storage
        .from(SPACE_AVATARS_BUCKET)
        .uploadToSignedUrl(path, token, file)

      if (uploadError) {
        setError(uploadError.message || 'Upload failed. Please try again.')
        return
      }

      const saved = await saveSpaceAvatar({ spaceId, path })
      if (!saved.success) {
        setError(saved.formError ?? 'Could not save profile picture.')
        return
      }

      setAvatarUrl(saved.data?.avatarUrl ?? null)
      setNotice('Space profile picture updated.')
      router.refresh()
    } catch {
      setError('Unexpected error while uploading profile picture.')
    } finally {
      setBusy(null)
    }
  }

  async function handleRemove() {
    setError(null)
    setNotice(null)
    setBusy('remove')
    try {
      const res = await removeSpaceAvatar({ spaceId })
      if (!res.success) {
        setError(res.formError ?? 'Could not remove profile picture.')
        return
      }
      setAvatarUrl(null)
      setNotice('Profile picture removed. Using monogram fallback.')
      router.refresh()
    } catch {
      setError('Unexpected error while removing profile picture.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="space-avatar-heading"
        className="rounded-3xl border border-border/80 bg-card p-4 shadow-card sm:p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={avatarUrl ?? 'monogram'}
                initial={shouldReduce ? false : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduce ? undefined : { opacity: 0, scale: 0.94 }}
                transition={shouldReduce ? { duration: 0 } : AVATAR_SPRING}
              >
                <SpaceAvatar
                  spaceId={spaceId}
                  spaceName={spaceName}
                  avatarUrl={avatarUrl}
                  size="lg"
                />
              </motion.div>
            </AnimatePresence>

            <div className="min-w-0 space-y-1">
              <h2
                id="space-avatar-heading"
                className="font-heading text-xl font-semibold tracking-tight text-foreground"
              >
                Space profile picture
              </h2>
              <p className="max-w-lg text-sm text-muted-foreground">
                Square brand mark shown on Seeker dashboards, Desk Passes, reservation
                history, and your Space header. Separate from venue gallery photos below.
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                JPEG, PNG, or WebP · up to 5 MB · square crop recommended
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
            <input
              ref={inputRef}
              id="space-avatar-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              tabIndex={-1}
              aria-hidden="true"
              onChange={handleFileSelected}
              disabled={busy !== null}
              className="sr-only"
              aria-label={`Upload profile picture for ${spaceName}`}
            />
            <Button
              type="button"
              variant="default"
              disabled={busy !== null}
              onClick={() => inputRef.current?.click()}
              className="h-auto min-h-12 min-w-12 gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-normal"
            >
              {busy === 'upload' ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-4" aria-hidden="true" />
              )}
              <span>
                {busy === 'upload'
                  ? 'Uploading…'
                  : avatarUrl
                    ? 'Replace picture'
                    : 'Upload picture'}
              </span>
            </Button>

            {avatarUrl && (
              <Button
                type="button"
                variant="outline"
                disabled={busy !== null}
                onClick={handleRemove}
                className="h-auto min-h-12 min-w-12 gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-normal"
              >
                {busy === 'remove' ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="size-4" aria-hidden="true" />
                )}
                <span>{busy === 'remove' ? 'Removing…' : 'Remove'}</span>
              </Button>
            )}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="avatar-error"
              initial={shouldReduce ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-4"
            >
              <Alert variant="destructive" role="alert">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            </motion.div>
          )}
          {notice && !error && (
            <motion.div
              key="avatar-notice"
              initial={shouldReduce ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="mt-4"
            >
              <Alert role="status" className="border-primary/30 bg-secondary/40">
                <CheckCircle2 className="size-4 text-primary" aria-hidden="true" />
                <AlertDescription className="font-medium text-foreground">
                  {notice}
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  )
}
