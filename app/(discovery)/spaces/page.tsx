import type { Metadata } from 'next'
import { unstable_cache } from 'next/cache'
import type { CSSProperties } from 'react'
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

async function loadDiscoveryCatalog() {
  const supabase = createPublicClient()
  const rawSpaces = await attachDiscoverySpacePhotos(
    supabase,
    await getDiscoverySpaces(supabase),
  )
  // Lead the default directory view with Spaces that have uploaded photography.
  return [...rawSpaces].sort((a, b) => {
    const aPhoto = a.cover_photo_url ? 1 : 0
    const bPhoto = b.cover_photo_url ? 1 : 0
    return bPhoto - aPhoto
  })
}

const getCachedDiscoveryCatalog = unstable_cache(
  loadDiscoveryCatalog,
  ['discovery-spaces-catalog-v1'],
  { revalidate: 30 },
)

export default async function SpacesPage() {
  const disableCache = process.env.PLAYWRIGHT_DISABLE_ISR === '1'
  if (disableCache) {
    await connection()
  }
  const spaces = disableCache
    ? await loadDiscoveryCatalog()
    : await getCachedDiscoveryCatalog()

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
