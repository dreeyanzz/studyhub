/**
 * Server Component loading skeleton for the Host Occupancy screen (STORY-12 design §3, STORY-17).
 *
 * Matches the one-screen workspace (Luke's #496 order on the Worq kit): breadcrumb, title and
 * chips, the grouped section links, then one window holding the seat map and the unit panel.
 * Announced to screen readers; the shimmer stops under reduced motion.
 */
const pulse = 'animate-pulse motion-reduce:animate-none'

export default function OccupancyLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="w-full">
      <span className="sr-only">Loading space occupancy...</span>

      <section className="hero wq-op-hero wq-op-hero--workspace">
        <div className="wrap wq-op-hero__wrap">
          <div className="wq-ws-head">
            {/* The same deep pine banner the page opens on, so nothing flips from light to dark. */}
            <div className="wq-ws-banner" data-cover="none">
              <span aria-hidden="true" className="wq-ws-banner__scrim" />
              <div className="wq-ws-banner__body">
                <div
                  className={`h-5 w-56 max-w-full rounded-[8px] bg-[#f8f9f3]/12 ${pulse}`}
                />
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-2">
                    <div className={`h-4 w-40 rounded-[6px] bg-[#f8f9f3]/10 ${pulse}`} />
                    <div
                      className={`h-12 w-96 max-w-full rounded-[10px] bg-[#f8f9f3]/16 ${pulse}`}
                    />
                    <div
                      className={`h-5 w-80 max-w-full rounded-[8px] bg-[#f8f9f3]/10 ${pulse}`}
                    />
                    <div className="flex flex-wrap gap-2">
                      <div className={`h-7 w-40 rounded-full bg-[#f8f9f3]/12 ${pulse}`} />
                      <div className={`h-7 w-48 rounded-full bg-[#f8f9f3]/12 ${pulse}`} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <div
                      className={`h-12 w-36 rounded-[10px] bg-[#f8f9f3]/16 ${pulse}`}
                    />
                    <div
                      className={`h-12 w-36 rounded-[10px] bg-[#f8f9f3]/16 ${pulse}`}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[#173c2d]/13 pb-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-10 w-24 rounded-[8px] bg-[#eff4e8] ${pulse}`}
                />
              ))}
            </div>
          </div>

          <div className="wq-ws-window">
            <div className="wq-ws-window__bar">
              <div className={`h-5 w-44 rounded-[6px] bg-[#e5eddc] ${pulse}`} />
              <div
                className={`h-11 w-64 max-w-full rounded-[10px] bg-[#e5eddc] ${pulse}`}
              />
            </div>
            <div className="wq-op-console wq-op-console--window">
              <div className="wq-ws-stage wq-ws-stage--flush">
                <div className="grid grid-cols-6 gap-2">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-14 rounded-[8px] border border-[#173c2d]/13 bg-[#f8f9f3] ${pulse}`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className={`h-5 w-36 rounded bg-[#e5eddc] ${pulse}`} />
                <div className={`h-24 w-full rounded-[12px] bg-[#eff4e8] ${pulse}`} />
                <div className="grid gap-2">
                  <div className={`h-12 rounded-[10px] bg-[#e5eddc] ${pulse}`} />
                  <div className={`h-12 rounded-[10px] bg-[#e5eddc] ${pulse}`} />
                  <div className={`h-12 rounded-[10px] bg-[#e5eddc] ${pulse}`} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
