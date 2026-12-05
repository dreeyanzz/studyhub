'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronRight, Star } from 'lucide-react'

import { FreshnessBadge } from '@/components/space/freshness-badge'
import { SpaceAvatar } from '@/components/space/space-avatar'

import { TAB_SPRING } from './bento-motion'

export interface SeatRadarSpace {
  id: string
  name: string
  address: string
  avatarUrl?: string | null
  isOpen: boolean
  hoursLabel: string
  availableUnits: number | null
  totalUnits: number | null
  hostUpdatedAt: string | null
  avgOverall: number | null
  reviewCount: number
}

interface SeatRadarTileProps {
  openSpaces: SeatRadarSpace[]
  topRatedSpaces: SeatRadarSpace[]
  openNowCount: number
  totalVerifiedCount: number
  totalAvailableUnits: number
}

type RadarTab = 'open' | 'top'

const TABS: ReadonlyArray<{ id: RadarTab; label: string }> = [
  { id: 'open', label: 'Open now' },
  { id: 'top', label: 'Top rated' },
]

function availabilityMeta(
  available: number | null,
  total: number | null,
  isOpen: boolean,
): { label: string; tone: 'open' | 'few' | 'full' | 'closed' } {
  if (!isOpen) return { label: 'Closed', tone: 'closed' }
  if (available === null || total === null || total <= 0) {
    return { label: 'Open now', tone: 'open' }
  }
  if (available === 0) return { label: 'Full', tone: 'full' }
  if (available <= 2) return { label: `${available}/${total} free`, tone: 'few' }
  return { label: `${available}/${total} free`, tone: 'open' }
}

/**
 * Live Metro Cebu Seat Radar tile (STORY-17):
 * Surfaces open Space counts, available units, Host-updated freshness (D-051),
 * and an animated `layoutId` tab switcher ("Open now" / "Top rated") with
 * 1-click links straight to each Space's seat map.
 */
export function SeatRadarTile({
  openSpaces,
  topRatedSpaces,
  openNowCount,
  totalVerifiedCount,
  totalAvailableUnits,
}: SeatRadarTileProps) {
  const [activeTab, setActiveTab] = useState<RadarTab>('open')
  const shouldReduce = useReducedMotion()

  const list = activeTab === 'open' ? openSpaces : topRatedSpaces

  return (
    <section aria-labelledby="seat-radar-heading" className="card wq-radar-card">
      <div className="wq-radar-head">
        <div className="min-w-0">
          <h2 id="seat-radar-heading" className="wq-bento-title">
            Available right now
          </h2>
          <p className="wq-radar-summary">
            <span className="wq-radar-pulse" aria-hidden="true" />
            <span>
              <strong>{openNowCount}</strong>/{totalVerifiedCount} Spaces open ·{' '}
              <strong>{totalAvailableUnits}</strong> free units
            </span>
          </p>
        </div>

        <LayoutGroup id="seeker-radar-tabs">
          <div role="tablist" aria-label="Seat radar sort" className="wq-radar-tabs">
            {TABS.map((tab) => {
              const isSelected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className="wq-radar-tab"
                  data-active={isSelected ? 'true' : 'false'}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="seeker-radar-tab-pill"
                      aria-hidden="true"
                      className="wq-radar-tab__bg"
                      transition={shouldReduce ? { duration: 0 } : TAB_SPRING}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </LayoutGroup>
      </div>

      <div role="tabpanel" className="wq-radar-body">
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={activeTab}
            initial={shouldReduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: shouldReduce ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="panel wq-radar-list"
          >
            {list.length === 0 ? (
              <li className="wq-radar-empty">
                No verified Spaces are open at this hour.
              </li>
            ) : (
              list.map((space) => {
                const avail = availabilityMeta(
                  space.availableUnits,
                  space.totalUnits,
                  space.isOpen,
                )
                return (
                  <li key={space.id} className="wq-radar-item">
                    <Link href={`/spaces/${space.id}`} className="wq-radar-row">
                      <SpaceAvatar
                        spaceId={space.id}
                        spaceName={space.name}
                        avatarUrl={space.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="wq-radar-space">{space.name}</p>
                        <p className="wq-radar-meta">
                          {activeTab === 'top' &&
                          space.avgOverall !== null &&
                          space.reviewCount > 0 ? (
                            <span className="wq-radar-rating">
                              <Star
                                aria-hidden="true"
                                className="size-3.5 shrink-0 fill-star text-star-stroke"
                              />
                              <span>
                                {space.avgOverall.toFixed(1)} ({space.reviewCount})
                              </span>
                            </span>
                          ) : space.hostUpdatedAt ? (
                            <FreshnessBadge
                              date={space.hostUpdatedAt}
                              className="wq-radar-fresh"
                            />
                          ) : (
                            <span className="wq-radar-fresh">{space.hoursLabel}</span>
                          )}
                        </p>
                      </div>

                      <div className="wq-radar-right">
                        <span className="wq-avail-pill" data-tone={avail.tone}>
                          {avail.label}
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className="wq-radar-chev size-4 shrink-0"
                        />
                      </div>
                    </Link>
                  </li>
                )
              })
            )}
          </motion.ul>
        </AnimatePresence>
      </div>

      <div className="wq-radar-foot">
        <Link href="/spaces" className="wq-sk-inline-link">
          <span>Open Metro Cebu map</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
    </section>
  )
}
