'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { spaceFallbackArt } from '@/lib/space/fallback-art'

import { MotionLink } from './bento-motion'
import type { RotationSpace } from './dashboard-helpers'

function rotationAvailability(space: RotationSpace): {
  label: string
  tone: 'open' | 'few' | 'full' | 'closed'
} | null {
  if (space.isOpen === null) return null
  if (!space.isOpen) return { label: 'Closed', tone: 'closed' }
  if (
    space.availableUnits !== null &&
    space.totalUnits !== null &&
    space.totalUnits > 0
  ) {
    if (space.availableUnits === 0) return { label: 'Full', tone: 'full' }
    if (space.availableUnits <= 2) {
      return {
        label: `${space.availableUnits}/${space.totalUnits} free`,
        tone: 'few',
      }
    }
    return {
      label: `${space.availableUnits}/${space.totalUnits} free`,
      tone: 'open',
    }
  }
  return { label: 'Open now', tone: 'open' }
}

interface RotationTileProps {
  spaces: RotationSpace[]
}

/**
 * "Your Rotation" Bento tile (STORY-17):
 * Clean hairline list of the Seeker's most-visited Spaces crossed with live
 * open status + free seat counts and direct 1-tap "Hold again" links.
 */
export function RotationTile({ spaces }: RotationTileProps) {
  return (
    <section aria-labelledby="rotation-heading" className="card wq-rotation-card">
      <div className="wq-bento-head">
        <h2 id="rotation-heading" className="wq-bento-title">
          Your rotation
        </h2>

        <Link href="/spaces" className="wq-sk-inline-link">
          <span>Explore all</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      {spaces.length === 0 ? (
        <div className="wq-rotation-empty">
          <p className="m-0 text-[15px] text-[#3c4d41]">
            None of your previously visited Spaces are listed right now.
          </p>
          <MotionLink href="/spaces" className="wq-sk-btn wq-sk-btn--outline">
            <span>Browse open Spaces</span>
          </MotionLink>
        </div>
      ) : (
        <ul className="panel wq-rotation-list">
          {spaces.map((space) => {
            const holdAgainHref =
              space.lastUnitId === null
                ? `/spaces/${space.spaceId}?from=history&unit_removed=1`
                : `/spaces/${space.spaceId}?unit=${space.lastUnitId}&from=history`
            const avail = rotationAvailability(space)
            const fallback = !space.coverPhotoUrl
              ? spaceFallbackArt(
                  { id: space.spaceId, name: space.spaceName },
                  space.tagIds,
                )
              : null

            return (
              <li key={space.spaceId} className="wq-rotation-row">
                <div className="wq-rotation-row__main">
                  <div className="wq-rotation-thumb" aria-hidden="true">
                    {space.coverPhotoUrl ? (
                      <Image
                        src={space.coverPhotoUrl}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    ) : fallback ? (
                      <div className="wq-rotation-thumb__art">
                        <span>{fallback.initials}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="wq-rotation-name-row">
                      <h3 className="wq-rotation-name">
                        <Link
                          href={`/spaces/${space.spaceId}`}
                          className="wq-rotation-name__link"
                        >
                          {space.spaceName}
                        </Link>
                      </h3>
                      {avail && (
                        <span className="wq-avail-pill" data-tone={avail.tone}>
                          {avail.label}
                        </span>
                      )}
                    </div>

                    <p className="wq-rotation-meta">
                      <span>
                        {space.visitCount} {space.visitCount === 1 ? 'visit' : 'visits'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Unit {space.lastUnitLabel}</span>
                    </p>
                  </div>
                </div>

                <MotionLink
                  href={holdAgainHref}
                  className="wq-sk-btn wq-sk-btn--outline shrink-0 whitespace-normal max-sm:w-full"
                >
                  <span>Hold again</span>
                  <ArrowRight aria-hidden="true" className="size-4 text-[#215c3f]" />
                </MotionLink>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
