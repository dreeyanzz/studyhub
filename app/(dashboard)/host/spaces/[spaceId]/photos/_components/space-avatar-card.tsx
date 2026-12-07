'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, ImagePlus, Loader2, Trash2 } from 'lucide-react'

import {
  HOST_INTERACTIVE_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'
import { SpaceAvatar } from '@/components/space/space-avatar'
import { Alert, AlertDescription } from '@/components/ui/alert'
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

/**
 * Dedicated Space Profile Picture / Logo manager on `/host/spaces/[spaceId]/photos`.
 * Completely separate from Space gallery photos (`space-photos`): uploads into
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
      <div className="grid min-w-0 grid-cols-1 gap-6">
        <div className="wq-hs-section-head">
          <div className="min-w-0 space-y-1">
            <h2 id="space-avatar-heading" className="wq-hs-section-title">
              Space profile picture
            </h2>
            <p className="text-[16px] text-pretty text-[#3c4d41]">
              Square brand mark for compact Worq surfaces, kept separate from your
              interior gallery below.
            </p>
          </div>
        </div>

        <div className="wq-st-split-7-5 min-w-0">
          {/* Left: Primary Avatar Controls */}
          <div className="card wq-hs-panel flex h-full min-w-0 flex-col justify-between gap-6 p-[16px] sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={avatarUrl ?? 'monogram'}
                  initial={shouldReduce ? false : { opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={shouldReduce ? undefined : { opacity: 0, scale: 0.94 }}
                  transition={shouldReduce ? { duration: 0 } : HOST_SPRING}
                  className="shrink-0"
                >
                  <SpaceAvatar
                    spaceId={spaceId}
                    spaceName={spaceName}
                    avatarUrl={avatarUrl}
                    size="lg"
                  />
                </motion.div>
              </AnimatePresence>

              <div className="min-w-0 space-y-2">
                <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                  {avatarUrl ? 'Space brand mark active' : 'Space monogram fallback'}
                </h3>
                <p className="text-[16px] leading-relaxed text-[#3c4d41]">
                  Shown on Seeker dashboards, Desk Passes, reservation history, and your
                  Host Space cards.
                </p>
                <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
                  JPEG, PNG, or WebP · up to 5 MB · square crop recommended
                </p>
              </div>
            </div>

            <div
              data-ui="avatar-storage-meta"
              className="grid min-w-0 gap-3 rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] p-[12px] sm:grid-cols-2 sm:p-4"
            >
              <div className="space-y-0.5">
                <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
                  Storage bucket
                </p>
                <p className="text-[15px] font-semibold text-[#173c2d]">
                  Dedicated square avatar
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
                  Verification status
                </p>
                <p className="text-[15px] font-semibold text-[#173c2d]">
                  Never triggers re-review
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <input
                ref={inputRef}
                id="space-avatar-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelected}
                disabled={busy !== null}
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
              />
              <motion.button
                type="button"
                disabled={busy !== null}
                onClick={() => inputRef.current?.click()}
                whileHover={shouldReduce || busy !== null ? undefined : { y: -1 }}
                whileTap={shouldReduce || busy !== null ? undefined : { scale: 0.98 }}
                transition={HOST_INTERACTIVE_SPRING}
                className="wq-hs-btn wq-hs-btn--primary"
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
              </motion.button>

              {avatarUrl && (
                <motion.button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleRemove}
                  whileHover={shouldReduce || busy !== null ? undefined : { y: -1 }}
                  whileTap={shouldReduce || busy !== null ? undefined : { scale: 0.98 }}
                  transition={HOST_INTERACTIVE_SPRING}
                  className="wq-hs-btn wq-hs-btn--outline"
                >
                  {busy === 'remove' ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="size-4 text-[#7a1a12]" aria-hidden="true" />
                  )}
                  <span>{busy === 'remove' ? 'Removing…' : 'Remove picture'}</span>
                </motion.button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  key="avatar-error"
                  initial={shouldReduce ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduce ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <Alert
                    variant="destructive"
                    role="alert"
                    className="rounded-[12px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
                  >
                    <AlertDescription className="text-[14px] font-medium text-[#7a1a12]">
                      {error}
                    </AlertDescription>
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
                >
                  <Alert
                    role="status"
                    className="rounded-[12px] border border-[#215c3f]/28 bg-[#e3efd6] text-[#173c2d] shadow-none"
                  >
                    <CheckCircle2 className="size-4 text-[#215c3f]" aria-hidden="true" />
                    <AlertDescription className="text-[14px] font-medium text-[#173c2d]">
                      {notice}
                    </AlertDescription>
                  </Alert>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Live Compact Surface Preview (distinguishes brand mark from gallery) */}
          <div
            data-ui="avatar-surface-preview"
            className="card flex h-full min-w-0 flex-col justify-between gap-4 rounded-[20px] border border-[#173c2d]/13 bg-[#f8f9f3] p-[16px] sm:p-6"
          >
            <div className="min-w-0 space-y-1">
              <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                Compact surface previews
              </h3>
              <p className="text-[15px] text-[#3c4d41]">
                How your profile mark renders beside your Space name across Worq.
              </p>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3">
              <div className="flex flex-wrap items-center gap-[12px] rounded-[14px] border border-[#173c2d]/12 bg-white px-[12px] py-3 sm:flex-nowrap sm:px-4 sm:py-3.5">
                <SpaceAvatar
                  spaceId={spaceId}
                  spaceName={spaceName}
                  avatarUrl={avatarUrl}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-[17px] font-semibold wrap-anywhere text-[#173c2d]">
                    {spaceName}
                  </p>
                  <p className="font-mono text-[13px] text-[#3c4d41]">
                    Space profile header · 56px square
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-[14px] border border-[#173c2d]/12 bg-white px-4 py-3">
                <SpaceAvatar
                  spaceId={spaceId}
                  spaceName={spaceName}
                  avatarUrl={avatarUrl}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-[16px] font-semibold wrap-anywhere text-[#173c2d]">
                    {spaceName}
                  </p>
                  <p className="font-mono text-[13px] text-[#3c4d41]">
                    Host portfolio row · 44px square
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-[12px] rounded-[14px] border border-[#215c3f]/22 bg-[#eff4e8] px-[12px] py-3 sm:flex-nowrap sm:px-4">
                <SpaceAvatar
                  spaceId={spaceId}
                  spaceName={spaceName}
                  avatarUrl={avatarUrl}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold wrap-anywhere text-[#173c2d]">
                    {spaceName}
                  </p>
                  <p className="font-mono text-[13px] text-[#3c4d41]">
                    Seeker Desk Pass · 32px badge
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
