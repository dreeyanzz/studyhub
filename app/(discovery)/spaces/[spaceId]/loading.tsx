/**
 * Loading skeleton for /spaces/[spaceId] (STORY-11 + STORY-17).
 * Mirrors the Worq editorial Space profile layout (header, bento photo gallery,
 * and 2-column seat map + sticky hold panel) in Botanical Cream & Soft Sage tones.
 */
export default function SpaceProfileLoading() {
  return (
    <main id="top" aria-busy="true" aria-label="Loading Space profile">
      <section className="section wq-sp-overview">
        <div className="wrap space-y-6">
          <div className="h-5 w-32 animate-pulse rounded-full bg-[#e5eddc]" />
          <div className="space-y-3">
            <div className="h-12 w-2/3 max-w-md animate-pulse rounded-xl bg-[#e5eddc]" />
            <div className="flex flex-wrap gap-3">
              <div className="h-5 w-56 animate-pulse rounded-full bg-[#e5eddc]" />
              <div className="h-5 w-28 animate-pulse rounded-full bg-[#e5eddc]" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-[#e5eddc]" />
            </div>
            <div className="h-4 w-full max-w-xl animate-pulse rounded-full bg-[#e5eddc]/80" />
          </div>

          <div className="wq-sp-gallery__grid wq-sp-gallery__grid--bento">
            <div className="min-h-[300px] animate-pulse rounded-xl bg-[#e5eddc]" />
            <div className="wq-sp-gallery__subgrid">
              <div className="aspect-[16/10] animate-pulse rounded-xl bg-[#e5eddc]" />
              <div className="aspect-[16/10] animate-pulse rounded-xl bg-[#e5eddc]" />
              <div className="aspect-[16/10] animate-pulse rounded-xl bg-[#e5eddc]" />
              <div className="aspect-[16/10] animate-pulse rounded-xl bg-[#e5eddc]" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <div className="h-8 w-28 animate-pulse rounded-full bg-[#e5eddc]" />
            <div className="h-8 w-36 animate-pulse rounded-full bg-[#e5eddc]" />
            <div className="h-8 w-24 animate-pulse rounded-full bg-[#e5eddc]" />
            <div className="h-8 w-32 animate-pulse rounded-full bg-[#e5eddc]" />
          </div>
        </div>
      </section>

      <section className="section ground-surface wq-sp-workspace">
        <div className="wrap space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="h-9 w-40 animate-pulse rounded-lg bg-[#f8f9f3]" />
              <div className="h-5 w-64 animate-pulse rounded-full bg-[#f8f9f3]" />
            </div>
            <div className="h-11 w-28 animate-pulse rounded-full bg-[#f8f9f3]" />
          </div>

          <div className="wq-sp-split">
            <div className="h-[360px] animate-pulse rounded-2xl bg-[#f8f9f3]" />
            <div className="h-[260px] animate-pulse rounded-2xl bg-[#ffffff]" />
          </div>
        </div>
      </section>
    </main>
  )
}
