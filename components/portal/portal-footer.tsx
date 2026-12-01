import Link from 'next/link'

const linkClass =
  'inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

/**
 * The signed-in portals' footer (STORY-17, #483), below the Seeker, Host and
 * Administrator pages. The public SiteFooter's links to the privacy policy (STORY-21)
 * and the Host page (STORY-17) were the only ones in the app, so a signed-in user had to
 * leave their portal for /spaces and scroll down to find them, and an Administrator
 * couldn't reach them at all while no Space was Verified (#482).
 *
 * It leaves out SiteFooter's Log in and Sign up links, which proxy.ts sends signed-in
 * users away from. It is the page's only footer, so it stays one contentinfo landmark.
 */
export function PortalFooter() {
  return (
    <footer className="mt-auto border-t border-border/80 bg-card/80 text-sm">
      <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <nav aria-label="Footer" className="min-w-0">
          <ul className="flex flex-wrap items-center gap-x-5">
            <li>
              <Link href="/spaces" className={linkClass}>
                Find a Space
              </Link>
            </li>
            <li>
              <Link href="/for-hosts" className={linkClass}>
                For Hosts
              </Link>
            </li>
            <li>
              <Link href="/privacy" className={linkClass}>
                Privacy policy
              </Link>
            </li>
          </ul>
        </nav>
        <p className="min-w-0 text-xs text-muted-foreground">
          Reservation fees run in sandbox mode, so no real money moves.
        </p>
      </div>
    </footer>
  )
}
