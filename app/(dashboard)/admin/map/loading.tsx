const pulse = 'animate-pulse motion-reduce:animate-none'

/**
 * Leaf loading skeleton for `/admin/map` so switching to Discovery Map in the
 * Administrator Console transitions immediately.
 */
export default function AdminMapLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="space-y-6">
      <span className="sr-only">Loading Discovery Map…</span>
      <div className="space-y-2" aria-hidden="true">
        <div className={`h-4 w-36 rounded bg-[#e5eddc] ${pulse}`} />
        <div className={`h-8 w-64 rounded-[10px] bg-[#e5eddc] ${pulse}`} />
      </div>
      <div
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]"
        aria-hidden="true"
      >
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className={`h-36 rounded-2xl border border-[#173c2d]/10 bg-white ${pulse}`}
            />
          ))}
        </div>
        <div
          className={`min-h-[460px] rounded-2xl border border-[#173c2d]/10 bg-white ${pulse}`}
        />
      </div>
    </div>
  )
}
