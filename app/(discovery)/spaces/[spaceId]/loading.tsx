import type { CSSProperties } from 'react'

import './space-profile.css'

/**
 * Loading state for the Space profile (`/spaces/[spaceId]`), shown at once when a Seeker opens a
 * Space from `/spaces`. It holds the profile's own frames (the triptych hero, then the seat
 * section) so the page fills in place rather than jumping (STORY-17).
 */
export default function SpaceProfileLoading() {
  return (
    <main
      className="sp-page sp-loading"
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="space-profile-loading"
    >
      <span className="sr-only">Loading space details…</span>

      <section className="hero hero--triptych sp-hero" aria-hidden="true">
        <div className="wrap">
          <div className="hero-text hero__grid grid">
            <div className="span-3 sp-hero__text">
              <span className="sp-sk sp-sk--pill" />
              <span className="sp-sk sp-sk--h1" />
              <span className="sp-sk sp-sk--h1 sp-sk--short" />
              <span className="sp-sk sp-sk--line" />
              <span className="sp-sk sp-sk--line sp-sk--short" />
            </div>
            <div className="span-6 sp-sk-collage start-4">
              <span className="sp-sk sp-sk--photo" />
              <span className="sp-sk sp-sk--card" />
            </div>
            <div className="span-3 hero__cta start-10">
              <span className="sp-sk sp-sk--btn" />
            </div>
          </div>
        </div>
      </section>

      <section
        className="section ground-surface sp-seats"
        aria-hidden="true"
        style={{ '--h': 2, '--hm': 3 } as CSSProperties}
      >
        <div className="wrap">
          <span className="sp-sk sp-sk--h2" />
          <div className="sp-booking">
            <div className="sp-booking__map">
              <div className="sp-sk-plan">
                {Array.from({ length: 18 }).map((_, i) => (
                  <span key={i} className="sp-sk sp-sk--tile" />
                ))}
              </div>
            </div>
            <div className="sp-booking__panel">
              <span className="sp-sk sp-sk--ticket" />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
