'use client'

// STORY-11, TSK-11.2: Client component for Host photo upload (D-010, D-063).
// Uploads photos directly from browser to Supabase Storage using signed upload URLs,
// bypassing Vercel and Next.js request body caps.

import { useRef, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RotateCcw,
  UploadCloud,
} from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import {
  ALLOWED_PHOTO_MIME_TYPES,
  MAX_PHOTO_FILE_SIZE,
} from '@/lib/validation/space-photos'
import {
  createPhotoUploadUrls,
  revalidatePhotos,
  type SignedUploadInfo,
} from '../actions'

interface PhotoUploadFormProps {
  spaceId: string
  sidePanel?: ReactNode
}

export interface UploadOutcome {
  uploadedCount: number
  failed: { file: File; reason: string }[]
}

type UploadToSignedUrl = (
  path: string,
  token: string,
  file: File,
) => Promise<{ error: { message: string } | null }>

/**
 * Uploads each file to its signed URL, in order. One failure doesn't stop the rest, and
 * every failed file is returned, so the Host can retry just those (design §3 Screen 2).
 */
export async function uploadToSignedUrls(
  files: File[],
  uploads: SignedUploadInfo[],
  upload: UploadToSignedUrl,
  onProgress?: (done: number) => void,
): Promise<UploadOutcome> {
  const failed: UploadOutcome['failed'] = []
  let uploadedCount = 0

  for (const [i, file] of files.entries()) {
    const uploadInfo = uploads[i]
    if (!uploadInfo) {
      failed.push({ file, reason: 'No upload link was prepared' })
    } else {
      try {
        const { error } = await upload(uploadInfo.path, uploadInfo.token, file)
        if (error) failed.push({ file, reason: error.message })
        else uploadedCount++
      } catch (err) {
        failed.push({
          file,
          reason: err instanceof Error ? err.message : 'Network error',
        })
      }
    }
    onProgress?.(i + 1)
  }

  return { uploadedCount, failed }
}

/**
 * The "Success" alert shown after an upload; its own component so a test can render it.
 * Light colours only, with no `dark:` variants: the app ships light mode only (D-031), and
 * with no `.dark` class `dark:` follows the OS setting, which put pale text on a
 * see-through dark green on the light page for anyone whose OS is in dark mode (#308).
 */
export function UploadSuccessAlert({ message }: { message: string }) {
  return (
    <Alert
      variant="default"
      className="rounded-[14px] border border-[#215c3f]/28 bg-[#e3efd6] text-[#173c2d] shadow-none"
      role="status"
    >
      <CheckCircle2 className="h-4 w-4 text-[#215c3f]" />
      <AlertTitle>Success</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export function PhotoUploadForm({ spaceId, sidePanel }: PhotoUploadFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [isDragging, setIsDragging] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  // The files whose upload failed last time, kept for "Retry failed uploads".
  const [failedFiles, setFailedFiles] = useState<File[]>([])
  const [uploadProgress, setUploadProgress] = useState<{
    current: number
    total: number
  } | null>(null)

  async function handleFiles(selectedFiles: FileList | File[]) {
    setErrorMessage(null)
    setSuccessMessage(null)
    setFailedFiles([])

    const filesArray = Array.from(selectedFiles)
    if (filesArray.length === 0) return

    if (filesArray.length > 10) {
      setErrorMessage('You can upload at most 10 photos at a time.')
      return
    }

    // Client-side pre-validation for immediate UX feedback
    for (const file of filesArray) {
      if (file.size <= 0) {
        setErrorMessage(`Photo "${file.name}" is empty.`)
        return
      }
      if (file.size > MAX_PHOTO_FILE_SIZE) {
        setErrorMessage(
          `Photo "${file.name}" exceeds the 5 MB limit. Please select a smaller photo.`,
        )
        return
      }
      if (!(ALLOWED_PHOTO_MIME_TYPES as readonly string[]).includes(file.type)) {
        setErrorMessage(
          `Photo "${file.name}" has an unsupported format. Supported formats: JPEG, PNG, WebP.`,
        )
        return
      }
    }

    startTransition(async () => {
      setUploadProgress({ current: 0, total: filesArray.length })

      // Step 1: Request signed upload URLs from Server Action
      const metadataPayload = {
        spaceId,
        files: filesArray.map((f) => ({
          name: f.name,
          size: f.size,
          type: f.type,
        })),
      }

      const res = await createPhotoUploadUrls(metadataPayload)

      if (!res.success || !res.data) {
        setErrorMessage(
          res.formError ??
            'Could not prepare photo upload. Please check your connection and try again.',
        )
        setUploadProgress(null)
        return
      }

      // Step 2: Upload each file directly from browser to Supabase Storage
      const bucket = createClient().storage.from('space-photos')
      const { uploadedCount, failed } = await uploadToSignedUrls(
        filesArray,
        res.data.uploads,
        (path, token, file) => bucket.uploadToSignedUrl(path, token, file),
        (done) => setUploadProgress({ current: done, total: filesArray.length }),
      )

      // Step 3: Revalidate server cache if any files succeeded
      if (uploadedCount > 0) {
        await revalidatePhotos(spaceId)
        router.refresh()
      }

      setUploadProgress(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      if (failed.length > 0) {
        setFailedFiles(failed.map((f) => f.file))
        const failedSummary = failed
          .map((f) => `"${f.file.name}" (${f.reason})`)
          .join(', ')

        if (uploadedCount > 0) {
          setErrorMessage(
            `Failed to upload ${failedSummary}. ${uploadedCount} other photo(s) uploaded successfully.`,
          )
        } else {
          setErrorMessage(`Failed to upload: ${failedSummary}. Please try again.`)
        }
      } else {
        setSuccessMessage(
          `Successfully uploaded ${uploadedCount} photo${uploadedCount > 1 ? 's' : ''}.`,
        )
      }
    })
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(true)
  }

  function onDragLeave(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const dropzone = (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      data-dragging={isDragging ? 'true' : undefined}
      className="card wq-st-dropzone flex h-full min-h-[380px] flex-col items-start justify-between gap-6 p-6 sm:p-8"
    >
      <div className="flex items-start gap-4">
        <div className="flex size-13 shrink-0 items-center justify-center rounded-[14px] border border-[#215c3f]/24 bg-[#eff4e8] text-[#215c3f]">
          <UploadCloud className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-heading text-[22px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
            Drop gallery images here
          </h3>
          <p className="max-w-lg text-[16px] leading-relaxed text-[#3c4d41]">
            Drop photos here or browse. JPEG, PNG or WebP, up to 5 MB each, 10 at a time.
          </p>
        </div>
      </div>

      <dl className="grid w-full gap-3 sm:grid-cols-3">
        <div className="rounded-[12px] border border-[#173c2d]/12 bg-[#f8f9f3] px-3.5 py-3">
          <dt className="font-mono text-[13px] font-medium text-[#3c4d41]">Formats</dt>
          <dd className="mt-0.5 text-[15px] font-semibold text-[#173c2d]">
            JPEG, PNG, WebP
          </dd>
        </div>
        <div className="rounded-[12px] border border-[#173c2d]/12 bg-[#f8f9f3] px-3.5 py-3">
          <dt className="font-mono text-[13px] font-medium text-[#3c4d41]">Max size</dt>
          <dd className="mt-0.5 text-[15px] font-semibold text-[#173c2d]">
            5 MB per photo
          </dd>
        </div>
        <div className="rounded-[12px] border border-[#173c2d]/12 bg-[#f8f9f3] px-3.5 py-3">
          <dt className="font-mono text-[13px] font-medium text-[#3c4d41]">Batch</dt>
          <dd className="mt-0.5 text-[15px] font-semibold text-[#173c2d]">
            Up to 10 files
          </dd>
        </div>
      </dl>

      {/* "Browse photos" is the control; the input itself stays out of the tab
          order, so keyboard focus never lands on an invisible element. */}
      <input
        ref={fileInputRef}
        type="file"
        id="photo-file-input"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={isPending}
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files)
        }}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={isPending}
          onClick={() => fileInputRef.current?.click()}
          className="wq-hs-btn wq-hs-btn--primary"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>
                {uploadProgress
                  ? `Uploading (${uploadProgress.current}/${uploadProgress.total})...`
                  : 'Preparing upload...'}
              </span>
            </>
          ) : (
            <>
              <ImagePlus className="size-4" aria-hidden="true" />
              <span>Browse photos</span>
            </>
          )}
        </button>
      </div>
    </div>
  )

  return (
    <div className="grid gap-5">
      <div className="wq-hs-section-head">
        <div className="space-y-1">
          <h2 id="photo-upload-heading" className="wq-hs-section-title">
            Upload Space Photos
          </h2>
          <p className="text-[16px] text-pretty text-[#3c4d41]">
            Add landscape workspace photos straight to storage for your public Space
            profile.
          </p>
        </div>
      </div>

      <noscript>
        <Alert
          variant="destructive"
          className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>JavaScript required</AlertTitle>
          <AlertDescription>Turn on JavaScript to upload photos.</AlertDescription>
        </Alert>
      </noscript>

      {errorMessage && (
        <Alert
          variant="destructive"
          role="alert"
          className="rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12] shadow-none"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="font-semibold text-[#7a1a12]">Upload error</AlertTitle>
          <AlertDescription className="space-y-3 wrap-anywhere text-[#7a1a12]">
            <p>{errorMessage}</p>
            {failedFiles.length > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                focusableWhenDisabled
                onClick={() => handleFiles(failedFiles)}
                className="wq-hs-btn wq-hs-btn--outline"
              >
                <RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" />
                {failedFiles.length === 1
                  ? 'Retry failed upload'
                  : 'Retry failed uploads'}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {successMessage && <UploadSuccessAlert message={successMessage} />}

      {sidePanel ? (
        <div className="wq-st-split-7-5">
          {dropzone}
          {sidePanel}
        </div>
      ) : (
        dropzone
      )}
    </div>
  )
}
