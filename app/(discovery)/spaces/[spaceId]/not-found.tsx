import Link from 'next/link'

import './space-profile.css'

/**
 * Custom 404 screen for `/spaces/[spaceId]` when a Space is missing, malformed, or not yet
 * verified (D-055).
 */
export default function SpaceNotFound() {
  return (
    <main id="top" className="sp-page">
      <section className="section ground-surface sp-seats sp-notfound">
        <div className="wrap">
          <div className="sp-note sp-notfound__card">
            <h1>Space not found</h1>
            <p>
              This study Space isn&apos;t available right now. It may have been removed or
              still be waiting for verification.
            </p>
            <Link href="/spaces" className="btn btn--primary">
              Browse all spaces
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
