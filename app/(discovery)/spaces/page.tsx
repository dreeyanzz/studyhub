import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { connection } from 'next/server'

import { DiscoveryShell } from '@/app/(public)/spaces/_components/discovery-shell'
import {
  attachDiscoverySpacePhotos,
  getDiscoverySpaces,
  type VerifiedSpaceSearchResult,
} from '@/lib/data/spaces'
import { formatHostFreshness } from '@/lib/space/freshness'
import { createPublicClient } from '@/lib/supabase/public'

// Discovery page (/spaces, STORY-08 + STORY-17): rebuilt on the exact Worq taste-skill system
// from app/(landing)/page.tsx.
// Deal: Worq brand palette (#f8f9f3 / #e5eddc / #173c2d / #215c3f / #e7cb83), Outfit + DM Mono,
// radius soft, buttons tonal, lit ground sage, nav-mega, footer-columns + close-type,
// hero collage (dealt), moment liquid-type on #host-updated (dealt, seed fc489794, 0 WebGL).
export const metadata: Metadata = {
  title: { absolute: 'Worq: verified study and co-working Spaces near you' },
  description:
    'Filter verified study and co-working Spaces by Wi-Fi speed, outlets, noise and hours, then inspect any seat map and hold a desk for ₱50.',
  openGraph: {
    type: 'website',
    title: 'Worq: verified study and co-working Spaces near you',
    description:
      'Search verified Spaces on an interactive map, check Host-updated availability and hold an exact unit.',
    images: [
      {
        url: '/images/public-landing/share.jpg',
        width: 1440,
        height: 900,
        alt: 'Worq study and co-working Space discovery',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
    'theme-color': '#f8f9f3',
  },
}

// Public Verified Spaces catalog is identical for every visitor (D-055).
export const revalidate = 60

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

function HeroDirectoryWindow({ spaces }: { spaces: VerifiedSpaceSearchResult[] }) {
  const previewRows = spaces.slice(0, 5)
  const leadSpace = previewRows[0] ?? null
  const leadFreshness = leadSpace?.host_updated_at
    ? formatHostFreshness(leadSpace.host_updated_at)
    : 'Host-updated map'
  const leadAvailability =
    leadSpace &&
    typeof leadSpace.available_units === 'number' &&
    typeof leadSpace.total_units === 'number' &&
    leadSpace.total_units > 0
      ? `${leadSpace.available_units} of ${leadSpace.total_units} units open`
      : 'Verified Space'

  return (
    <div
      className="hero__art span-6 start-7"
      role="img"
      aria-label="Live directory of verified study and co-working Spaces with unit availability and Host-updated freshness"
    >
      <div className="ly-piece ly-piece--main wq-hero-win" aria-hidden="true">
        <div className="wq-hero-win__bar">
          <span className="wq-hero-win__dots">
            <i />
            <i />
            <i />
          </span>
          <span>Worq / Verified Spaces</span>
        </div>
        <div className="wq-hero-win__body">
          <div className="wq-hero-win__head">
            <p className="wq-hero-win__title">Directory snapshot</p>
            <span className="wq-hero-win__pill">{spaces.length} verified</span>
          </div>
          <div className="wq-hero-win__rows">
            {previewRows.length > 0 ? (
              previewRows.map((space) => {
                const hasCounts =
                  typeof space.available_units === 'number' &&
                  typeof space.total_units === 'number' &&
                  space.total_units > 0
                const tone = !hasCounts
                  ? 'open'
                  : space.available_units === 0
                    ? 'full'
                    : (space.available_units ?? 0) <= 2
                      ? 'few'
                      : 'open'
                const tagPreview = space.curated_tags
                  .slice(0, 2)
                  .map((t) => t.label.replace(/^[^:]+:\s*/, ''))
                  .join(' · ')
                return (
                  <div key={space.id} className="wq-hero-win__row">
                    <div>
                      <span className="wq-hero-win__name">{space.name}</span>
                      <span className="wq-hero-win__sub">
                        {tagPreview || space.address}
                      </span>
                    </div>
                    <span className="wq-hero-win__state" data-tone={tone}>
                      {hasCounts ? `${space.available_units} open` : 'Verified'}
                    </span>
                  </div>
                )
              })
            ) : (
              <div className="wq-hero-win__row">
                <div>
                  <span className="wq-hero-win__name">Verified Spaces catalog</span>
                  <span className="wq-hero-win__sub">
                    Approved Spaces appear here automatically
                  </span>
                </div>
                <span className="wq-hero-win__state">Ready</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="ly-piece ly-piece--note wq-hero-note" aria-hidden="true">
        <div className="wq-hero-note__head">
          <p className="wq-hero-note__title">
            {leadSpace ? leadSpace.name : 'Hold terms'}
          </p>
          <span className="wq-hero-win__pill">₱50 hold</span>
        </div>
        <div className="wq-hero-note__line">
          <span className="wq-hero-note__dot" />
          <span>
            <b>{leadAvailability}</b> · {leadFreshness}
          </span>
        </div>
        <div className="wq-hero-note__line">
          <span className="wq-hero-note__dot wq-hero-note__dot--brass" />
          <span>
            <b>10-minute</b> payment window · <b>15–120 min</b> wait
          </span>
        </div>
      </div>
    </div>
  )
}

export default async function SpacesPage() {
  if (process.env.PLAYWRIGHT_DISABLE_ISR === '1') {
    await connection()
  }
  const supabase = createPublicClient()
  const rawSpaces = await attachDiscoverySpacePhotos(
    supabase,
    await getDiscoverySpaces(supabase),
  )
  // Lead the default directory view with verified Spaces that have uploaded photography.
  const spaces = [...rawSpaces].sort((a, b) => {
    const aPhoto = a.cover_photo_url ? 1 : 0
    const bPhoto = b.cover_photo_url ? 1 : 0
    return bPhoto - aPhoto
  })

  return (
    <main id="top">
      <section
        className="hero hero--collage wq-disc-hero"
        data-enter
        aria-labelledby="hero-h"
      >
        <div className="wrap">
          <div className="hero-text hero__grid grid">
            <div className="hero__text span-5">
              <h1 id="hero-h">Study and co-working Spaces near you</h1>
              <p className="hero__lead">
                Filter verified Spaces by Wi-Fi speed, outlets, noise and hours. Open any
                seat map to hold an exact unit for ₱50.
              </p>
              <div className="btn-row">
                <a className="btn btn--primary" href="#directory">
                  Inspect seats{arrow}
                </a>
                <a className="btn btn--secondary" href="#host-updated">
                  See freshness rules
                </a>
              </div>
              <p className="hero__proof">
                {spaces.length} verified {spaces.length === 1 ? 'Space' : 'Spaces'} · ₱50
                reservation fee · 10-minute payment window
              </p>
            </div>
            <HeroDirectoryWindow spaces={spaces} />
          </div>
        </div>
      </section>

      <section
        className="section wq-disc-section"
        id="directory"
        style={{ '--h': 2, '--hm': 2 } as CSSProperties}
        aria-labelledby="directory-h"
      >
        <div className="wrap">
          <div className="wq-disc-head grid">
            <h2 id="directory-h" className="span-5">
              Verified Spaces on the map
            </h2>
            <p className="span-6 wq-disc-head__lead start-7">
              Search by campus, street, or Space name. Every filter combines with AND so
              every result fits your session.
            </p>
          </div>
          <DiscoveryShell spaces={spaces} />
        </div>
      </section>

      <section
        className="section ground-surface statement wq-fresh-section"
        id="host-updated"
        style={{ '--h': 1, '--hm': 1 } as CSSProperties}
        aria-labelledby="freshness-h"
      >
        <div className="wrap">
          <h2
            id="freshness-h"
            className="mo-lt__type"
            data-moment="liquid-type"
            data-moment-opts='{"strength": 0.9}'
          >
            Host-updated seat maps
          </h2>
          <div className="wq-fresh-grid grid">
            <p className="span-5 wq-fresh-lead">
              Each timestamp records when the Host last confirmed that unit. Holds, lapses
              and check-ins never move it, so you know how recent the map is before you
              travel.
            </p>
            <ul className="span-6 wq-fresh-rows start-7">
              <li>
                <b>Availability source</b>
                <span>
                  Hosts update walk-ins in one tap; active holds lock units automatically.
                </span>
              </li>
              <li>
                <b>Curated filters</b>
                <span>
                  Match Wi-Fi speed, outlets, noise level, air conditioning, hours, price
                  tier and unit type.
                </span>
              </li>
              <li>
                <b>Hold terms</b>
                <span>
                  ₱50 reservation fee, 10-minute payment window, and a 15 to 120-minute
                  wait window.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  )
}
