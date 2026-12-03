'use client'

import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

export interface SpacePhotoItem {
  name: string
  url: string
}

export type SpacePhoto = SpacePhotoItem

export interface SpacePhotoGalleryProps {
  spaceName: string
  photos: SpacePhotoItem[]
}

/**
 * Editorial multi-photo gallery for /spaces/[spaceId] (STORY-11 + STORY-17).
 * Renders a crisp bento grid with zero captions under images and an accessible
 * full-screen lightbox with keyboard navigation.
 */
export function SpacePhotoGallery({ spaceName, photos }: SpacePhotoGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const closeLightbox = useCallback(() => setActiveIndex(null), [])
  const showPrev = useCallback(() => {
    setActiveIndex((prev) =>
      prev === null ? null : (prev - 1 + photos.length) % photos.length,
    )
  }, [photos.length])
  const showNext = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % photos.length))
  }, [photos.length])

  useEffect(() => {
    if (activeIndex === null) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeLightbox()
      } else if (event.key === 'ArrowLeft') {
        showPrev()
      } else if (event.key === 'ArrowRight') {
        showNext()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIndex, closeLightbox, showPrev, showNext])

  if (photos.length === 0) {
    return (
      <div className="wq-sp-gallery">
        <div className="wq-sp-gallery__empty" role="status">
          <ImageOff className="size-5 text-[#215c3f]" aria-hidden="true" />
          <p>No photos uploaded yet for {spaceName}.</p>
        </div>
      </div>
    )
  }

  const lead = photos[0]
  const rest = photos.slice(1, 5)
  const gridVariant =
    photos.length === 1
      ? 'wq-sp-gallery__grid--single'
      : photos.length === 2
        ? 'wq-sp-gallery__grid--duo'
        : 'wq-sp-gallery__grid--bento'

  return (
    <div className="wq-sp-gallery" aria-label={`Photos of ${spaceName}`}>
      <div className={`wq-sp-gallery__grid ${gridVariant}`}>
        <button
          type="button"
          className="wq-sp-gallery__btn wq-sp-gallery__btn--lead"
          onClick={() => setActiveIndex(0)}
          aria-label={`View photo 1 of ${photos.length} for ${spaceName}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lead.url}
            alt={`${spaceName} interior view 1`}
            width={640}
            height={400}
            className="wq-sp-gallery__img"
            loading="eager"
          />
        </button>

        {photos.length === 2 ? (
          <button
            type="button"
            className="wq-sp-gallery__btn wq-sp-gallery__btn--lead"
            onClick={() => setActiveIndex(1)}
            aria-label={`View photo 2 of ${photos.length} for ${spaceName}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={rest[0].url}
              alt={`${spaceName} interior view 2`}
              width={640}
              height={400}
              className="wq-sp-gallery__img"
              loading="eager"
            />
          </button>
        ) : rest.length > 0 ? (
          <div
            className={`wq-sp-gallery__subgrid ${
              rest.length === 1 ? 'wq-sp-gallery__subgrid--single' : ''
            }`}
          >
            {rest.map((photo, idx) => {
              const photoNumber = idx + 2
              return (
                <button
                  key={photo.name}
                  type="button"
                  className="wq-sp-gallery__btn"
                  onClick={() => setActiveIndex(idx + 1)}
                  aria-label={`View photo ${photoNumber} of ${photos.length} for ${spaceName}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={`${spaceName} interior view ${photoNumber}`}
                    width={640}
                    height={400}
                    className="wq-sp-gallery__img"
                    loading="lazy"
                  />
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      {activeIndex !== null && photos[activeIndex] ? (
        <div
          className="wq-sp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${spaceName} photo ${activeIndex + 1} of ${photos.length}`}
        >
          <button
            type="button"
            className="wq-sp-lightbox__backdrop"
            onClick={closeLightbox}
            aria-label="Close photo viewer"
            tabIndex={-1}
          />
          <div className="wq-sp-lightbox__panel">
            <div className="wq-sp-lightbox__bar">
              <span className="font-mono text-sm">
                {activeIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                className="wq-sp-lightbox__btn"
                onClick={closeLightbox}
                aria-label="Close photo viewer"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photos[activeIndex].url}
              alt={`${spaceName} interior view ${activeIndex + 1}`}
              className="wq-sp-lightbox__img"
            />
            {photos.length > 1 ? (
              <div className="wq-sp-lightbox__bar">
                <button
                  type="button"
                  className="wq-sp-lightbox__btn"
                  onClick={showPrev}
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  className="wq-sp-lightbox__btn"
                  onClick={showNext}
                  aria-label="Next photo"
                >
                  <span>Next</span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
