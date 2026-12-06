import '../../(public)/discovery.css'

/**
 * Route-level loading state for `/spaces` while verified Spaces are queried on the server.
 */
export default function SpacesLoading() {
  return (
    <main
      id="top"
      className="wq-discovery-page"
      aria-busy="true"
      data-testid="spaces-loading"
    >
      <span role="status" aria-live="polite" className="sr-only">
        Loading verified study Spaces…
      </span>
      <section className="section ground-base wq-disc-section" aria-hidden="true">
        <div className="wrap">
          <div className="wq-disc-head">
            <h1 className="wq-disc-head__title">Search for Spaces</h1>
          </div>
          <div className="wq-disc__split">
            <div className="wq-disc__controls">
              <div className="wq-search__combo" style={{ minHeight: '58px' }} />
            </div>
            <div className="wq-disc__pane wq-disc__pane--list">
              <div className="wq-list__feed">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="card wq-card"
                    style={{ minHeight: '240px', opacity: 0.6 }}
                  />
                ))}
              </div>
            </div>
            <div className="wq-disc__pane wq-disc__pane--map">
              <div className="wq-disc__map-frame">
                <div className="wq-map__loading">Loading interactive map…</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
