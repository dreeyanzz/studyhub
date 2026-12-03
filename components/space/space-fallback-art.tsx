import type { CSSProperties } from 'react'

import { spaceFallbackArt } from '@/lib/space/fallback-art'
import { cn } from '@/lib/utils'

import './space-fallback-art.css'

export interface SpaceFallbackArtProps {
  space: { id: string; name: string }
  /** Curated tag ids (noise_silent, …); they pick the pattern where they say something. */
  tagIds?: readonly string[]
  /**
   * card: still, with the Space's initials, filling a card's photo frame.
   * backdrop: the profile's first screen behind its words; the blobs drift slowly (held still for
   * reduced motion) and no initials, since the heading already names the Space.
   */
  variant?: 'card' | 'backdrop'
  className?: string
}

/**
 * The artwork a Space shows while it has no photographs (STORY-17): its own palette, blob layout,
 * pattern and initials, dealt from its id (lib/space/fallback-art), so the card and the profile of
 * one Space match and two Spaces rarely do. Decorative: the words around it carry the name.
 */
export function SpaceFallbackArt({
  space,
  tagIds = [],
  variant = 'card',
  className,
}: SpaceFallbackArtProps) {
  const art = spaceFallbackArt(space, tagIds)
  const style = {
    '--sa-base': art.palette.base,
    '--sa-angle': `${art.angle}deg`,
    '--sa-tint': art.palette.blobs[1],
  } as CSSProperties

  return (
    <div
      className={cn('space-art', className)}
      data-variant={variant}
      data-pattern={art.pattern}
      data-palette={art.palette.id}
      style={style}
      aria-hidden="true"
    >
      {art.blobs.map((blob, i) => (
        <span
          key={i}
          className="space-art__blob"
          data-blob={i + 1}
          style={{
            left: `${blob.x}%`,
            top: `${blob.y}%`,
            width: `${blob.size}%`,
            background: `radial-gradient(circle, ${blob.color} 0%, transparent 68%)`,
          }}
        />
      ))}
      <span className="space-art__pattern" />
      {variant === 'card' ? (
        <span className="space-art__initials">{art.initials}</span>
      ) : null}
    </div>
  )
}
