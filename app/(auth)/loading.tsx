/**
 * Route-level loading state for `/login`, `/register`, and `/choose-role`
 * so navigating from the public top bar transitions immediately instead of
 * waiting on dynamic searchParams or session checks.
 */
export default function AuthLoading() {
  return (
    <section
      aria-busy="true"
      data-testid="auth-loading"
      className="hero hero--split wq-auth-hero"
    >
      <span role="status" aria-live="polite" className="sr-only">
        Loading sign-in page…
      </span>
      <div className="wrap" aria-hidden="true">
        <div className="hero-text hero__grid wq-auth-grid grid">
          <div className="hero__text span-5 wq-auth-form-col">
            <div className="wq-auth-head space-y-3">
              <div className="h-9 w-3/4 animate-pulse rounded-md bg-[#173c2d]/10" />
              <div className="h-4 w-full animate-pulse rounded bg-[#173c2d]/10" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-[#173c2d]/10" />
            </div>
            <div className="wq-auth-body mt-6 space-y-4">
              <div className="h-11 w-full animate-pulse rounded-full bg-[#173c2d]/10" />
              <div className="h-11 w-full animate-pulse rounded-lg bg-[#173c2d]/10" />
              <div className="h-11 w-full animate-pulse rounded-lg bg-[#173c2d]/10" />
              <div className="h-11 w-full animate-pulse rounded-lg bg-[#215c3f]/20" />
            </div>
          </div>
          <div className="span-7 hidden lg:block">
            <div className="min-h-[460px] w-full animate-pulse rounded-2xl bg-[#173c2d]/10" />
          </div>
        </div>
      </div>
    </section>
  )
}
