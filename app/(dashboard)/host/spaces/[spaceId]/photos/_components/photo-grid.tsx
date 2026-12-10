'use client'

// STORY-11, TSK-11.2, STORY-17: Host photo grid component (D-031, D-063, D-100).
// Displays uploaded interior workspace photos with zero captions under images,
// crisp top file metadata headers, hover zoom inside frames, and 48px delete links.

import { useState } from 'react'
import Link from 'next/link'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ImageOff, Trash2 } from 'lucide-react'

import {
  HOST_INTERACTIVE_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'
import { formatDateTime } from '@/lib/space/format'

import { ConfirmPhotoRemoval } from './confirm-photo-removal'

export interface PhotoItem {
  name: string
  url: string
  sizeBytes?: number
  createdAt?: string
}

interface PhotoGridProps {
  spaceId: string
  spaceName: string
  photos: PhotoItem[]
}

function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === null || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function PhotoGrid({ spaceId, spaceName, photos }: PhotoGridProps) {
  const shouldReduceMotion = useReducedMotion()
  const [removingName, setRemovingName] = useState<string | null>(null)

  const removingIndex = removingName
    ? photos.findIndex((photo) => photo.name === removingName)
    : -1
  const removingPhoto = removingIndex >= 0 ? photos[removingIndex] : null

  if (photos.length === 0) {
    return (
      <div className="grid gap-6">
        <div className="wq-hs-section-head">
          <div className="space-y-1">
            <h2 className="wq-hs-section-title">No Space photos uploaded yet</h2>
            <p className="text-[16px] text-pretty text-[#3c4d41]">
              Add photos so Seekers know what to expect.
            </p>
          </div>
          <a href="#photo-upload-zone" className="wq-hs-btn wq-hs-btn--primary">
            Upload photos
          </a>
        </div>

        <div className="wq-st-split-7-5">
          <div
            data-ui="gallery-empty-preview"
            className="card flex h-full min-h-[340px] flex-col justify-between gap-5 rounded-[20px] border border-dashed border-[#173c2d]/22 bg-[#f8f9f3] p-6"
            style={{
              backgroundImage:
                'radial-gradient(rgba(23, 60, 45, 0.12) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-[12px] border border-[#173c2d]/14 bg-white text-[#215c3f]">
                <ImageOff className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-semibold text-[#173c2d]">
                  Gallery grid preview
                </h3>
                <p className="text-[14px] text-[#3c4d41]">
                  Uploaded photos appear here in chronological order across a 3-column
                  grid.
                </p>
              </div>
            </div>

            <svg
              viewBox="0 0 480 180"
              className="h-auto w-full"
              role="img"
              aria-label="Empty three-column Space photo gallery preview"
            >
              <rect
                x="0"
                y="0"
                width="148"
                height="180"
                rx="14"
                fill="#ffffff"
                stroke="#173c2d"
                strokeOpacity="0.16"
              />
              <rect x="12" y="14" width="44" height="10" rx="5" fill="#e5eddc" />
              <rect x="12" y="34" width="124" height="92" rx="10" fill="#eff4e8" />
              <rect
                x="12"
                y="138"
                width="124"
                height="28"
                rx="8"
                fill="#f8f9f3"
                stroke="#173c2d"
                strokeOpacity="0.14"
              />

              <rect
                x="166"
                y="0"
                width="148"
                height="180"
                rx="14"
                fill="#ffffff"
                stroke="#173c2d"
                strokeOpacity="0.16"
              />
              <rect x="178" y="14" width="44" height="10" rx="5" fill="#e5eddc" />
              <rect x="178" y="34" width="124" height="92" rx="10" fill="#eff4e8" />
              <rect
                x="178"
                y="138"
                width="124"
                height="28"
                rx="8"
                fill="#f8f9f3"
                stroke="#173c2d"
                strokeOpacity="0.14"
              />

              <rect
                x="332"
                y="0"
                width="148"
                height="180"
                rx="14"
                fill="#ffffff"
                stroke="#173c2d"
                strokeOpacity="0.16"
              />
              <rect x="344" y="14" width="44" height="10" rx="5" fill="#e5eddc" />
              <rect x="344" y="34" width="124" height="92" rx="10" fill="#eff4e8" />
              <rect
                x="344"
                y="138"
                width="124"
                height="28"
                rx="8"
                fill="#f8f9f3"
                stroke="#173c2d"
                strokeOpacity="0.14"
              />
            </svg>
          </div>

          <div className="card wq-hs-panel flex h-full flex-col justify-between gap-4 p-4 sm:gap-5 sm:p-6">
            <div className="space-y-2">
              <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]">
                Ready for your first upload
              </h3>
              <p className="text-[16px] leading-relaxed text-[#3c4d41]">
                Your first uploaded photo becomes the lead card image on the discovery map
                and your public Space profile.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a href="#photo-upload-zone" className="wq-hs-btn wq-hs-btn--primary">
                Add gallery photos
              </a>
              <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                Back to Spaces
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid gap-5">
        <div className="wq-hs-section-head">
          <div className="space-y-0.5">
            <h2 className="wq-hs-section-title">Uploaded Photos ({photos.length})</h2>
            <p className="text-[16px] text-pretty text-[#3c4d41]">
              Interior and workspace shots shown on your Space profile and discovery
              cards.
            </p>
          </div>
          <a href="#photo-upload-zone" className="wq-hs-btn wq-hs-btn--outline">
            Add more photos
          </a>
        </div>

        {removingPhoto ? (
          <ConfirmPhotoRemoval
            spaceId={spaceId}
            spaceName={spaceName}
            fileName={removingPhoto.name}
            photoUrl={removingPhoto.url}
            position={removingIndex + 1}
            total={photos.length}
            onCancel={() => setRemovingName(null)}
          />
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {photos.map((photo, index) => (
            <motion.article
              key={photo.name}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { ...HOST_SPRING, delay: Math.min(index * 0.04, 0.24) }
              }
              className="card wq-hs-panel wq-st-photo-card flex flex-col gap-3 p-4"
            >
              {/* Metadata header sits above the image frame — zero captions under images */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-[13px] font-semibold text-[#173c2d] tabular-nums">
                  #{index + 1} of {photos.length}
                </h3>
                <span className="font-mono text-[13px] font-medium text-[#173c2d] tabular-nums">
                  {photo.sizeBytes !== undefined ? formatBytes(photo.sizeBytes) : null}
                  {photo.sizeBytes !== undefined && photo.createdAt ? ' · ' : null}
                  {photo.createdAt ? `Uploaded ${formatDateTime(photo.createdAt)}` : null}
                </span>
              </div>

              <div className="wq-st-photo-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  // Design §2/§3: generic alt text, numbered in upload order. No "Photo of":
                  // screen readers already say "image" (jsx-a11y/img-redundant-alt).
                  alt={`${spaceName}, ${index + 1} of ${photos.length}`}
                  loading="lazy"
                />
              </div>

              <motion.div
                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                transition={HOST_INTERACTIVE_SPRING}
              >
                <Link
                  href={`/host/spaces/${spaceId}/photos?remove=${encodeURIComponent(photo.name)}#confirm`}
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey ||
                      event.button !== 0
                    ) {
                      return
                    }
                    event.preventDefault()
                    setRemovingName(photo.name)
                  }}
                  className="wq-hs-btn wq-hs-btn--outline w-full text-[14px]"
                >
                  <Trash2 className="size-4 shrink-0 text-[#7a1a12]" aria-hidden="true" />
                  Delete photo
                  <span className="sr-only">
                    {' '}
                    {index + 1} of {photos.length}
                  </span>
                </Link>
              </motion.div>
            </motion.article>
          ))}
        </div>
      </div>
    </MotionConfig>
  )
}
