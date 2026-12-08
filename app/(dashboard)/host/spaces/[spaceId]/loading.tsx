const pulse = 'animate-pulse motion-reduce:animate-none'

/**
 * Shared loading skeleton for `[spaceId]` Host workspaces (`edit`, `delete`, `seat-map`, `photos`, `tags`, `check-in`).
 */
export default function SpaceWorkspaceLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="w-full">
      <span className="sr-only">Loading Space workspace...</span>
      <section className="hero wq-op-hero wq-op-hero--workspace">
        <div className="wrap wq-op-hero__wrap space-y-5">
          <div className="wq-ws-head">
            {/* The same deep pine banner the page opens on, so nothing flips from light to dark. */}
            <div className="wq-ws-banner" data-cover="none">
              <span aria-hidden="true" className="wq-ws-banner__scrim" />
              <div className="wq-ws-banner__body">
                <div
                  className={`h-5 w-52 max-w-full rounded-[8px] bg-[#f8f9f3]/12 ${pulse}`}
                />
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-2">
                    <div
                      className={`h-11 w-80 max-w-full rounded-[10px] bg-[#f8f9f3]/16 ${pulse}`}
                    />
                    <div
                      className={`h-5 w-64 max-w-full rounded-[8px] bg-[#f8f9f3]/10 ${pulse}`}
                    />
                  </div>
                  <div className={`h-12 w-36 rounded-[10px] bg-[#f8f9f3]/16 ${pulse}`} />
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
          <div
            className={`h-80 w-full rounded-[18px] border border-[#173c2d]/10 bg-white ${pulse}`}
          />
        </div>
      </section>
    </div>
  )
}
