/**
 * Tool-panel loading skeleton for the Host Occupancy screen (STORY-12 design §3, STORY-17).
 *
 * The Space banner and `SpaceSubNav` remain mounted in `[spaceId]/layout.tsx`.
 * Announced to screen readers; the shimmer stops under reduced motion.
 */
const pulse = 'animate-pulse motion-reduce:animate-none'

export default function OccupancyLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="w-full">
      <span className="sr-only">Loading space occupancy...</span>

      <div className="wq-ws-window">
        <div className="wq-ws-window__bar">
          <div className={`h-5 w-44 rounded-[6px] bg-[#e5eddc] ${pulse}`} />
          <div className={`h-11 w-64 max-w-full rounded-[10px] bg-[#e5eddc] ${pulse}`} />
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
  )
}
