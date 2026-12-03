'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  type Variants,
} from 'framer-motion'

import { cn } from '@/lib/utils'
import { useHydrated } from './use-hydrated'

export interface SpacePhoto {
  name: string
  url: string
}

interface SpacePhotoGalleryProps {
  spaceName: string
  photos: SpacePhoto[]
  className?: string
}

/** Wall photographs settle in one after another when the wall scrolls into view (STORY-17). */
const WALL_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 16, transition: { duration: 0 } },
  shown: (index: number) => ({
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 260, damping: 30, delay: index * 0.07 },
  }),
}

/** The viewer's photo slides a little in the direction you step and crossfades with the last. */
const PHOTO_VARIANTS: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -36 }),
}

/**
 * The Space's photographs (STORY-11, TSK-11.4, FR-1.3), oldest first, as a captionless wall on the
 * taste-skill grid (STORY-17). Each photograph opens a full-size viewer in a native <dialog>
 * (Escape and the close button shut it; arrow keys step through), so nothing slides on the page.
 */
export function SpacePhotoGallery({
  spaceName,
  photos,
  className,
}: SpacePhotoGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const wallRef = useRef<HTMLUListElement>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [direction, setDirection] = useState(1)
  const total = photos.length
  const hydrated = useHydrated()
  const wallInView = useInView(wallRef, { once: true, amount: 0.2 })
  const wallState = !hydrated || wallInView ? 'shown' : 'hidden'

  const step = useCallback(
    (delta: number) => {
      setDirection(delta < 0 ? -1 : 1)
      setOpenIndex((index) => (index === null ? index : (index + delta + total) % total))
    },
    [total],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (openIndex !== null && !dialog.open) dialog.showModal()
    if (openIndex === null && dialog.open) dialog.close()
  }, [openIndex])

  if (total === 0) {
    return (
      <div data-testid="space-photos-empty" className={cn('sp-wall-empty', className)}>
        <p className="sp-wall-empty__title">No photos of this Space yet.</p>
        <p className="muted">The Host hasn&apos;t uploaded any.</p>
      </div>
    )
  }

  const shown = photos.slice(0, 5)
  const current = openIndex === null ? null : photos[openIndex]

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn('sp-wall-box', className)}>
        <ul
          ref={wallRef}
          className="sp-wall"
          data-count={shown.length}
          aria-label={`Photos of ${spaceName}`}
        >
          {shown.map((photo, index) => (
            <motion.li
              key={photo.name}
              className="sp-wall__item"
              variants={WALL_VARIANTS}
              custom={index}
              initial={false}
              animate={wallState}
            >
              <button
                type="button"
                className="sp-wall__btn"
                onClick={() => setOpenIndex(index)}
                aria-label={`Open photo ${index + 1} of ${total} of ${spaceName}`}
              >
                <Image
                  src={photo.url}
                  alt={`${spaceName}, photo ${index + 1} of ${total}`}
                  width={1200}
                  height={900}
                  sizes="(max-width: 640px) 100vw, 960px"
                  className="sp-wall__img"
                />
              </button>
            </motion.li>
          ))}
        </ul>

        <dialog
          ref={dialogRef}
          className="sp-viewer"
          aria-label={`Photos of ${spaceName}`}
          onClose={() => setOpenIndex(null)}
          onKeyDown={(event) => {
            if (total < 2) return
            if (event.key === 'ArrowRight') step(1)
            if (event.key === 'ArrowLeft') step(-1)
          }}
        >
          {current ? (
            <motion.div
              className="sp-viewer__body"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            >
              <div className="sp-viewer__frame">
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={current.name}
                    className="sp-viewer__slide"
                    custom={direction}
                    variants={PHOTO_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                      x: { type: 'spring', stiffness: 340, damping: 34 },
                      opacity: { duration: 0.2 },
                    }}
                  >
                    <Image
                      src={current.url}
                      alt={`${spaceName}, photo ${(openIndex ?? 0) + 1} of ${total}`}
                      fill
                      sizes="100vw"
                      className="sp-viewer__img"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="sp-viewer__bar">
                <span className="t-small" aria-live="polite">
                  {(openIndex ?? 0) + 1} of {total}
                </span>
                <div className="sp-viewer__actions">
                  {total > 1 ? (
                    <>
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => step(-1)}
                      >
                        Previous photo
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => step(1)}
                      >
                        Next photo
                      </button>
                    </>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => setOpenIndex(null)}
                  >
                    Close photos
                  </button>
                </div>
              </div>
            </motion.div>
          ) : null}
        </dialog>
      </div>
    </MotionConfig>
  )
}
