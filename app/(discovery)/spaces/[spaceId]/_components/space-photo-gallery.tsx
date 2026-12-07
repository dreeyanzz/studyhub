'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import Image from 'next/image'

import { SpaceFallbackArt } from '@/components/space/space-fallback-art'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from 'framer-motion'

export interface SpacePhoto {
  name: string
  url: string
}

/** The backdrop cycles through at most this many photographs; the viewer shows them all. */
const BACKDROP_LIMIT = 6
/** How long each photograph stands behind the section before the next fades in. */
const BACKDROP_INTERVAL_MS = 6000
const FADE_S = 1.2
const DRIFT_S = 7.5

interface SpacePhotosState {
  spaceId: string
  spaceName: string
  tagIds: readonly string[]
  photos: SpacePhoto[]
  backdrop: SpacePhoto[]
  index: number
  paused: boolean
  togglePaused: () => void
  show: (index: number) => void
  openViewer: (index?: number) => void
}

const SpacePhotosContext = createContext<SpacePhotosState | null>(null)

function useSpacePhotos(): SpacePhotosState {
  const value = useContext(SpacePhotosContext)
  if (!value) throw new Error('SpacePhotos parts must sit inside <SpacePhotosProvider>.')
  return value
}

/** The viewer's photo slides a little in the direction you step and crossfades with the last. */
const PHOTO_VARIANTS: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -36 }),
}

/**
 * The Space's photographs (STORY-11, TSK-11.4, FR-1.3), oldest first, as the photos section's own
 * background (STORY-17): they crossfade behind the section under a dark scrim, and the controls pick
 * one or open them all full size in a native <dialog> (Escape and the close button shut it; arrow
 * keys step through). The provider holds the state the backdrop, the controls and the viewer share.
 */
export function SpacePhotosProvider({
  spaceId,
  spaceName,
  tagIds = [],
  photos,
  children,
}: {
  spaceId: string
  spaceName: string
  /** Curated tag ids; with no photographs they help pick the Space's artwork. */
  tagIds?: readonly string[]
  photos: SpacePhoto[]
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [direction, setDirection] = useState(1)
  const total = photos.length
  const backdrop = photos.slice(0, BACKDROP_LIMIT)
  const backdropCount = backdrop.length

  const togglePaused = useCallback(() => setPaused((p) => !p), [])

  const show = useCallback(
    (next: number) => {
      if (backdropCount === 0) return
      setIndex(((next % backdropCount) + backdropCount) % backdropCount)
    },
    [backdropCount],
  )
  const openViewer = useCallback((at?: number) => setOpenIndex(at ?? 0), [])
  const step = useCallback(
    (delta: number) => {
      setDirection(delta < 0 ? -1 : 1)
      setOpenIndex((i) => (i === null ? i : (i + delta + total) % total))
    },
    [total],
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (openIndex !== null && !dialog.open) dialog.showModal()
    if (openIndex === null && dialog.open) dialog.close()

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog) setOpenIndex(null)
    }
    dialog.addEventListener('click', handleBackdropClick)
    return () => {
      dialog.removeEventListener('click', handleBackdropClick)
    }
  }, [openIndex])

  const current = openIndex === null ? null : photos[openIndex]

  return (
    <SpacePhotosContext.Provider
      value={{
        spaceId,
        spaceName,
        tagIds,
        photos,
        backdrop,
        index,
        paused,
        togglePaused,
        show,
        openViewer,
      }}
    >
      <MotionConfig reducedMotion="user">
        {children}
        {total > 0 ? (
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
        ) : null}
      </MotionConfig>
    </SpacePhotosContext.Provider>
  )
}

/**
 * The photographs behind the section, edge to edge (the Space's own artwork while there are none): the current one fades in and drifts slowly in,
 * and the next takes over every few seconds. It waits while the section is off screen or the tab is
 * hidden, and holds still for reduced motion. Decorative: the words and the viewer carry the names.
 */
export function SpacePhotoBackdrop() {
  const { backdrop, index, paused, show, spaceId, spaceName, tagIds } = useSpacePhotos()
  const layerRef = useRef<HTMLDivElement>(null)
  const inView = useInView(layerRef, { amount: 0.25 })
  const reduced = useReducedMotion()
  const count = backdrop.length

  useEffect(() => {
    if (count < 2 || !inView || reduced || paused) return
    const timer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') show(index + 1)
    }, BACKDROP_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [count, inView, reduced, paused, index, show])

  // No photographs yet: the Space's own artwork (its palette and layout, the same as on its card)
  // drifts behind the words instead (CSS, transform only; still for reduced motion).
  if (count === 0) {
    return (
      <div className="sp-backdrop sp-backdrop--ambient" aria-hidden="true">
        <SpaceFallbackArt
          space={{ id: spaceId, name: spaceName }}
          tagIds={tagIds}
          variant="backdrop"
        />
        <div className="sp-backdrop__scrim" />
      </div>
    )
  }

  return (
    <div ref={layerRef} className="sp-backdrop" aria-hidden="true">
      {backdrop.map((photo, i) => {
        const active = i === index
        return (
          <motion.div
            key={photo.name}
            className="sp-backdrop__slide"
            initial={false}
            animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 1.08 }}
            transition={{
              opacity: { duration: FADE_S, ease: 'easeInOut' },
              scale: active
                ? { duration: DRIFT_S, ease: 'linear' }
                : { duration: 0, delay: FADE_S },
            }}
          >
            <Image
              src={photo.url}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              className="sp-backdrop__img"
            />
          </motion.div>
        )
      })}
      <div className="sp-backdrop__scrim" />
    </div>
  )
}

/** Which photograph is behind the section (one dot each), and the way into the full-size viewer. */
export function SpacePhotoControls() {
  const { photos, backdrop, index, paused, togglePaused, show, openViewer, spaceName } =
    useSpacePhotos()
  const total = photos.length

  if (total === 0) return null

  return (
    <div className="sp-photo-ctl">
      <button
        type="button"
        className="btn btn--secondary sp-photo-ctl__open"
        onClick={() => openViewer(index)}
      >
        {total === 1 ? 'See the photo' : `See all ${total} photos`}
      </button>
      {backdrop.length > 1 ? (
        <div
          className="sp-photo-ctl__dots"
          role="group"
          aria-label={`Photo behind this section of ${spaceName}`}
        >
          <button
            type="button"
            className="btn btn--secondary sp-photo-ctl__pause"
            aria-pressed={paused}
            aria-label={paused ? 'Resume photo slideshow' : 'Pause photo slideshow'}
            onClick={togglePaused}
          >
            {paused ? 'Play' : 'Pause'}
          </button>
          {backdrop.map((photo, i) => (
            <button
              key={photo.name}
              type="button"
              className="sp-photo-ctl__dot"
              aria-label={`Show photo ${i + 1} of ${backdrop.length}`}
              aria-pressed={i === index}
              onClick={() => show(i)}
            >
              {i === index ? (
                <motion.span
                  layoutId="sp-photo-dot"
                  className="sp-photo-ctl__dot-on"
                  transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
