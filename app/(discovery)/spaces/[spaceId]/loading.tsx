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
      id="top"
      className="sp-page sp-loading"
      aria-busy="true"
      data-testid="space-profile-loading"
    >
      <span role="status" aria-live="polite" className="sr-only">
        Loading space details…
      </span>

      <section className="hero ground-inverse sp-hero" aria-hidden="true">
        <div className="wrap">
          <div className="sp-hero__grid grid">
            <div className="span-6 sp-hero__text">
              <span className="sp-sk sp-sk--pill" />
              <span className="sp-sk sp-sk--h1" />
              <span className="sp-sk sp-sk--h1 sp-sk--short" />
              <span className="sp-sk sp-sk--line" />
              <span className="sp-sk sp-sk--line sp-sk--short" />
              <span className="sp-sk sp-sk--btn" />
            </div>
            <div className="span-5 start-8">
              <span className="sp-sk sp-sk--panel" />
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
          <div className="sp-booking grid">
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
