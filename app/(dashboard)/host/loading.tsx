const pulse = 'animate-pulse motion-reduce:animate-none'

/**
 * Loading skeleton for `/host` and `/host/spaces`.
 */
export default function HostLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="w-full">
      <span className="sr-only">Loading Host Portal...</span>
      <section className="hero wq-hs-hero wq-hs-hero--full">
        <div className="wrap wq-hs-hero__wrap space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2.5">
              <div
                className={`h-10 w-64 max-w-full rounded-[10px] bg-[#e5eddc] ${pulse}`}
              />
              <div
                className={`h-5 w-80 max-w-full rounded-[8px] bg-[#eff4e8] ${pulse}`}
              />
            </div>
            <div className={`h-12 w-40 rounded-[10px] bg-[#e5eddc] ${pulse}`} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className={`h-28 rounded-[16px] border border-[#173c2d]/10 bg-white ${pulse}`}
              />
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className={`h-44 rounded-[18px] border border-[#173c2d]/10 bg-white ${pulse}`}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
