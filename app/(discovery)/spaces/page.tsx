import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import { connection } from 'next/server'

import { DiscoveryShell } from '@/app/(public)/spaces/_components/discovery-shell'
import { attachDiscoverySpacePhotos, getDiscoverySpaces } from '@/lib/data/spaces'
import { createPublicClient } from '@/lib/supabase/public'

// Discovery page (/spaces, STORY-08 + STORY-17): rebuilt on the exact Worq taste-skill system
// from app/(landing)/page.tsx.
export const metadata: Metadata = {
  title: { absolute: 'Worq: study and co-working Spaces near you' },
  description:
    'Filter study and co-working Spaces by Wi-Fi speed, outlets, noise and hours, then inspect any seat map and hold a desk for ₱50.',
  openGraph: {
    type: 'website',
    title: 'Worq: study and co-working Spaces near you',
    description:
      'Search Spaces on an interactive map, check Host-updated availability and hold an exact unit.',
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

// Public Spaces catalog is identical for every visitor (D-055).
export const revalidate = 60

export default async function SpacesPage() {
  if (process.env.PLAYWRIGHT_DISABLE_ISR === '1') {
    await connection()
  }
  const supabase = createPublicClient()
  const rawSpaces = await attachDiscoverySpacePhotos(
    supabase,
    await getDiscoverySpaces(supabase),
  )
  // Lead the default directory view with Spaces that have uploaded photography.
  const spaces = [...rawSpaces].sort((a, b) => {
    const aPhoto = a.cover_photo_url ? 1 : 0
    const bPhoto = b.cover_photo_url ? 1 : 0
    return bPhoto - aPhoto
  })

  return (
    <main id="top">
      <section
        className="section wq-disc-section"
        id="directory"
        style={{ '--h': 1, '--hm': 1 } as CSSProperties}
        aria-labelledby="directory-h"
      >
        <div className="wrap">
          <div className="wq-disc-head">
            <h1 id="directory-h" className="wq-disc-head__title">
              Search for Spaces
            </h1>
          </div>
          <DiscoveryShell spaces={spaces} />
        </div>
      </section>

      <section
        className="wq-fresh-section"
        id="host-updated"
        aria-labelledby="freshness-h"
      >
        <div className="wrap wq-fresh-wrap">
          <div className="wq-fresh-head">
            <div className="wq-fresh-title-col">
              <span className="wq-fresh-eyebrow">
                <span className="wq-fresh-dot" aria-hidden="true" />
                Live availability
              </span>
              <h2 id="freshness-h" className="wq-fresh-h2">
                Host-updated seat maps
              </h2>
            </div>
            <p className="wq-fresh-lead">
              Each timestamp records when the Host last confirmed that unit. Holds, lapses
              and check-ins never move it, so you know how recent the map is before you
              travel.
            </p>
          </div>

          <ul className="wq-fresh-cards">
            <li className="wq-fresh-card">
              <span className="wq-fresh-card__num">01 · SOURCE</span>
              <h3>Availability source</h3>
              <p>
                Hosts update walk-ins in one tap; active holds lock units automatically.
              </p>
            </li>
            <li className="wq-fresh-card">
              <span className="wq-fresh-card__num">02 · FILTERS</span>
              <h3>Curated filters</h3>
              <p>
                Match Wi-Fi speed, outlets, noise level, air conditioning, hours, price
                tier and unit type.
              </p>
            </li>
            <li className="wq-fresh-card">
              <span className="wq-fresh-card__num">03 · TERMS</span>
              <h3>Hold terms</h3>
              <p>
                ₱50 reservation fee, 10-minute payment window, and a 15 to 120-minute wait
                window.
              </p>
            </li>
          </ul>
        </div>
      </section>
    </main>
  )
}
