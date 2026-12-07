'use client'

import Link from 'next/link'
import '../../(public)/discovery.css'

interface SpacesErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

/**
 * Route-level error boundary for `/spaces` with plain-language recovery.
 */
export default function SpacesError({ reset }: SpacesErrorProps) {
  return (
    <main id="top" className="wq-discovery-page">
      <section className="section ground-base wq-disc-section">
        <div className="wrap">
          <div className="wq-list__empty" role="alert">
            <h1 className="wq-list__empty-title">
              We couldn&apos;t load study Spaces right now.
            </h1>
            <p className="wq-list__empty-body">
              Check your connection and try again, or return to the home page.
            </p>
            <div
              className="wq-list__empty-act"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '10px',
              }}
            >
              <button type="button" onClick={reset} className="btn btn--primary">
                Try again
              </button>
              <Link href="/" className="btn btn--secondary">
                Back to home
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
