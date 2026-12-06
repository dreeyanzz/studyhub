'use client'

import Link from 'next/link'
import { ArrowRight, Clock, Moon, Plug, Search, VolumeX, Wifi } from 'lucide-react'

import { MotionLink } from './bento-motion'

const INTENT_PRESETS = [
  {
    label: 'Open now',
    href: '/spaces?hours=open_now',
    icon: Clock,
  },
  {
    label: 'Quiet zone',
    href: '/spaces?tags=noise_quiet',
    icon: VolumeX,
  },
  {
    label: 'Fast Wi-Fi',
    href: '/spaces?tags=wifi_fast',
    icon: Wifi,
  },
  {
    label: 'Power outlets',
    href: '/spaces?tags=outlets_all',
    icon: Plug,
  },
  {
    label: 'Late night',
    href: '/spaces?hours=open_late',
    icon: Moon,
  },
] as const

/**
 * Intent-first Quick-Launch Bar on /seeker (STORY-04, FR-1.1, STORY-17).
 * Rendered in the Hero Left Bento tile while the Seeker has no active hold.
 * Pairs a working GET search bar with one-tap preset chips wired to real /spaces
 * query parameters (`hours`, `tags`).
 */
export function FindSpaceCard() {
  return (
    <section aria-labelledby="find-space-heading" className="card wq-bento-launch">
      <div className="wq-bento-head">
        <h2 id="find-space-heading" className="wq-bento-title">
          Where are you working today?
        </h2>

        <Link href="/spaces" className="wq-sk-inline-link whitespace-normal">
          <span>Find a Space</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      <form
        action="/spaces"
        method="get"
        role="search"
        aria-label="Search Spaces from dashboard"
        className="wq-bento-search"
      >
        <label htmlFor="seeker-dashboard-search" className="sr-only">
          Area, district, or Space name
        </label>
        <div className="wq-bento-search__capsule">
          <div className="wq-bento-search__input-wrap">
            <Search aria-hidden="true" className="wq-sk-search-icon" />
            <input
              id="seeker-dashboard-search"
              name="q"
              type="search"
              maxLength={100}
              placeholder="Search area, district, or Space name..."
              className="wq-sk-search-input"
            />
          </div>
          <button
            type="submit"
            className="wq-sk-btn wq-sk-btn--primary shrink-0 whitespace-normal max-sm:w-full"
          >
            <span>Find a seat</span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </button>
        </div>
      </form>

      <div className="wq-bento-intents__list" aria-label="Quick filter presets">
        {INTENT_PRESETS.map((preset) => {
          const Icon = preset.icon
          return (
            <MotionLink
              key={preset.href}
              href={preset.href}
              lift={-2}
              className="wq-intent-chip"
            >
              <Icon aria-hidden="true" className="size-4 shrink-0 text-[#215c3f]" />
              <span>{preset.label}</span>
            </MotionLink>
          )
        })}
      </div>
    </section>
  )
}
