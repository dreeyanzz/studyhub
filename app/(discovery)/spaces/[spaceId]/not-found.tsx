import Link from 'next/link'

import './space-profile.css'

/**
 * Custom 404 screen for `/spaces/[spaceId]` when a Space is missing, malformed, or not yet
 * verified (D-055).
 */
export default function SpaceNotFound() {
  return (
    <main id="top" className="sp-page">
      <section className="section ground-surface sp-seats">
        <div className="wrap">
          <div className="sp-note" style={{ maxWidth: '520px', marginInline: 'auto' }}>
            <h1>Space not found</h1>
            <p>
              This study Space isn&apos;t available right now — it may have been removed
              or is still waiting for verification.
            </p>
            <div style={{ marginTop: '8px' }}>
              <Link href="/spaces" className="btn btn--primary">
                Browse all spaces
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
