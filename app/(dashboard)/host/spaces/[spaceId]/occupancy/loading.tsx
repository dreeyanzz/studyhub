/**
 * Server Component loading skeleton for the Host Occupancy screen (STORY-12 design §3, STORY-17).
 *
 * Matches the light Worq two-band layout with screen-reader loading announcement
 * and reduced-motion-safe shimmer placeholders.
 */
export default function OccupancyLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="w-full">
      <span className="sr-only">Loading space occupancy...</span>

      <section className="wq-op-hero">
        <div className="wrap wq-op-hero__wrap">
          <div className="space-y-4">
            <div className="h-5 w-48 max-w-full animate-pulse rounded-[8px] bg-[#e5eddc] motion-reduce:animate-none" />
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="h-4 w-32 animate-pulse rounded-[6px] bg-[#e5eddc] motion-reduce:animate-none" />
                <div className="h-10 w-72 max-w-full animate-pulse rounded-[10px] bg-[#e5eddc] motion-reduce:animate-none" />
                <div className="h-5 w-80 max-w-full animate-pulse rounded-[8px] bg-[#eff4e8] motion-reduce:animate-none" />
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="h-12 w-36 animate-pulse rounded-[10px] bg-[#e5eddc] motion-reduce:animate-none" />
                <div className="h-12 w-36 animate-pulse rounded-[10px] bg-[#e5eddc] motion-reduce:animate-none" />
              </div>
            </div>

            <div className="wq-hs-kpi-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="wq-hs-kpi">
                  <div className="h-4 w-24 animate-pulse rounded bg-[#eff4e8] motion-reduce:animate-none" />
                  <div className="h-8 w-14 animate-pulse rounded bg-[#e5eddc] motion-reduce:animate-none" />
                  <div className="h-3 w-32 animate-pulse rounded bg-[#eff4e8] motion-reduce:animate-none" />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[#173c2d]/13 pb-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-11 w-24 animate-pulse rounded-[8px] bg-[#eff4e8] motion-reduce:animate-none"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="wq-op-section">
        <div className="wrap wq-op-section__wrap">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="h-12 w-64 max-w-full animate-pulse rounded-[10px] bg-[#eff4e8] motion-reduce:animate-none" />
            <div className="h-12 w-32 animate-pulse rounded-[10px] bg-[#eff4e8] motion-reduce:animate-none" />
          </div>

          <div className="wq-op-console">
            <div className="wq-op-canvas">
              <div className="h-5 w-36 animate-pulse rounded bg-[#e5eddc] motion-reduce:animate-none" />
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse rounded-[8px] border border-[#173c2d]/13 bg-[#f8f9f3] motion-reduce:animate-none"
                  />
                ))}
              </div>
            </div>

            <div className="wq-hs-panel space-y-4 p-6">
              <div className="h-6 w-36 animate-pulse rounded bg-[#e5eddc] motion-reduce:animate-none" />
              <div className="h-4 w-28 animate-pulse rounded bg-[#eff4e8] motion-reduce:animate-none" />
              <div className="h-12 w-full animate-pulse rounded-[10px] bg-[#eff4e8] motion-reduce:animate-none" />
              <div className="grid grid-cols-3 gap-2">
                <div className="h-12 animate-pulse rounded-[10px] bg-[#e5eddc] motion-reduce:animate-none" />
                <div className="h-12 animate-pulse rounded-[10px] bg-[#e5eddc] motion-reduce:animate-none" />
                <div className="h-12 animate-pulse rounded-[10px] bg-[#e5eddc] motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
