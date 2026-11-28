'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Building2, Compass, History, LayoutDashboard, Search } from 'lucide-react'

import { signOut } from '@/app/(auth)/actions'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { dashboardFor, type UserRole } from '@/lib/auth/role-guard'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

// An outline, not only the button's box-shadow ring: the shadow fades in over the
// button's 200 ms transition, so a fast Tab shows no ring at first (D-031, D-093).
const headerFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid'

const NAV_TRANSITION_KEY = 'worq:nav-transition'

const roleLabels: Record<UserRole, string> = {
  seeker: 'Seeker',
  host: 'Host',
  admin: 'Administrator',
}

const portalSubtitles: Record<UserRole, string> = {
  seeker: 'Seeker Portal',
  host: 'Host Portal',
  admin: 'Admin Portal',
}

function markToPortalTransition(value: 'spaces-to-seeker' | 'spaces-to-host') {
  try {
    sessionStorage.setItem(NAV_TRANSITION_KEY, value)
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

export type HeaderViewer =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'unconfirmed' }
  | { status: 'confirmed'; role: UserRole; displayName: string }

const navPillClass = cn(
  buttonVariants({ variant: 'ghost' }),
  headerFocus,
  'h-auto min-h-12 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-normal text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-2xs sm:px-3.5',
)

const activePillClass = 'bg-card font-semibold text-foreground shadow-2xs'

export async function fetchHeaderViewer(
  supabase: ReturnType<typeof createClient>,
): Promise<HeaderViewer> {
  // Fast local cookie check first: signed-out visitors resolve immediately without
  // waiting on a network round-trip, while signed-in sessions still verify via getUser().
  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) return { status: 'guest' }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { status: 'guest' }

  // Role and role_confirmed come from profiles, never user_metadata (D-095).
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, role_confirmed')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) return { status: 'guest' }
  if (!profile.role_confirmed) return { status: 'unconfirmed' }

  return {
    status: 'confirmed',
    role: profile.role,
    displayName: profile.full_name || user.email || 'Your account',
  }
}

function PublicMainNav({ isSpaces }: { isSpaces: boolean }) {
  return (
    <nav
      aria-label="Main"
      className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-subtle/90 p-1 sm:mr-auto"
    >
      <Link
        href="/spaces"
        aria-current={isSpaces ? 'page' : undefined}
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          headerFocus,
          'h-auto min-h-12 rounded-lg px-3 py-2.5 text-sm font-semibold whitespace-normal text-foreground hover:bg-card hover:shadow-2xs sm:px-4',
          isSpaces && activePillClass,
        )}
      >
        Find a Space
      </Link>
      <Link
        href="/#how-it-works"
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          headerFocus,
          'hidden h-auto min-h-12 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-normal text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-2xs md:inline-flex',
        )}
      >
        How it works
      </Link>
      <Link
        href="/for-hosts"
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          headerFocus,
          'h-auto min-h-12 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-normal text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-2xs sm:px-3.5',
        )}
      >
        For Hosts
      </Link>
    </nav>
  )
}

const iconOnlyLinkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  headerFocus,
  'group relative h-12 min-h-12 min-w-12 rounded-xl px-3 py-2 text-muted-foreground transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none hover:scale-[1.03] hover:bg-surface-subtle hover:text-foreground active:scale-[0.97]',
)

const centeredActivePillClass = cn(
  buttonVariants({ variant: 'ghost' }),
  headerFocus,
  'h-auto min-h-12 min-w-12 gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground shadow-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none hover:bg-primary-hover hover:text-primary-foreground active:scale-[0.98]',
)

const iconTooltipClass =
  'pointer-events-none absolute top-full left-1/2 z-50 mt-2 hidden -translate-x-1/2 translate-y-1 rounded-lg bg-forest-deep px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:block'

export function SiteHeaderNavView({
  viewer,
  pathname,
  animateFromPortal = false,
}: {
  viewer: HeaderViewer
  pathname: string | null
  animateFromPortal?: boolean
}) {
  const isSpaces = pathname === '/spaces' || Boolean(pathname?.startsWith('/spaces/'))

  if (viewer.status === 'confirmed') {
    const dashboardHref = dashboardFor(viewer.role)
    const isMorphSpacesNav =
      isSpaces && (viewer.role === 'seeker' || viewer.role === 'host')

    if (isMorphSpacesNav) {
      const collapseLabelClass = animateFromPortal
        ? 'inline-block overflow-hidden whitespace-nowrap motion-safe:animate-[worq-nav-label-collapse_320ms_cubic-bezier(0.22,1,0.36,1)_both]'
        : 'sr-only'

      return (
        <>
          <nav aria-label="Main" className="flex items-center gap-1 sm:mr-auto">
            {viewer.role === 'seeker' ? (
              <>
                <Link
                  href="/seeker"
                  aria-label="Dashboard"
                  title="Dashboard"
                  onClick={() => markToPortalTransition('spaces-to-seeker')}
                  className={iconOnlyLinkClass}
                >
                  <LayoutDashboard aria-hidden="true" className="size-4 shrink-0" />
                  <span className={collapseLabelClass}>Dashboard</span>
                  <span aria-hidden="true" className={iconTooltipClass}>
                    Dashboard
                  </span>
                </Link>
                <Link
                  href="/seeker/reservations"
                  aria-label="My reservations"
                  title="My reservations"
                  onClick={() => markToPortalTransition('spaces-to-seeker')}
                  className={iconOnlyLinkClass}
                >
                  <History aria-hidden="true" className="size-4 shrink-0" />
                  <span className={collapseLabelClass}>My reservations</span>
                  <span aria-hidden="true" className={iconTooltipClass}>
                    My reservations
                  </span>
                </Link>
              </>
            ) : (
              <Link
                href="/host"
                aria-label="Spaces"
                title="Spaces"
                onClick={() => markToPortalTransition('spaces-to-host')}
                className={iconOnlyLinkClass}
              >
                <Building2 aria-hidden="true" className="size-4 shrink-0" />
                <span className={collapseLabelClass}>Spaces</span>
                <span aria-hidden="true" className={iconTooltipClass}>
                  Spaces
                </span>
              </Link>
            )}
          </nav>

          <Link
            href="/spaces"
            aria-current="page"
            className={cn(
              centeredActivePillClass,
              animateFromPortal &&
                'motion-safe:animate-[worq-nav-pill-center_340ms_cubic-bezier(0.22,1,0.36,1)_both]',
            )}
          >
            {viewer.role === 'host' ? (
              <>
                <Compass aria-hidden="true" className="size-4 shrink-0" />
                <span>Discovery map</span>
              </>
            ) : (
              <>
                <Search aria-hidden="true" className="size-4 shrink-0" />
                <span>Find a Space</span>
              </>
            )}
          </Link>

          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-3 sm:ml-auto">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-forest-mid text-xs font-bold text-white shadow-2xs"
              >
                {viewer.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold wrap-anywhere text-foreground sm:text-base">
                    {viewer.displayName}
                  </p>
                  <Badge variant="secondary">{roleLabels[viewer.role]}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {portalSubtitles[viewer.role]}
                </p>
              </div>
            </div>
            <form action={signOut}>
              <Button
                variant="outline"
                size="default"
                type="submit"
                className={cn(
                  headerFocus,
                  'h-auto min-h-12 max-w-full shrink rounded-xl border-border bg-card px-4 py-2 whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
                )}
              >
                Log out
              </Button>
            </form>
          </div>
        </>
      )
    }

    return (
      <>
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-subtle/90 p-1 sm:mr-auto"
        >
          <Link href={dashboardHref} className={navPillClass}>
            Dashboard
          </Link>
          <Link
            href="/spaces"
            aria-current={isSpaces ? 'page' : undefined}
            className={cn(navPillClass, isSpaces && activePillClass)}
          >
            Find a Space
          </Link>
        </nav>

        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2.5 sm:ml-auto sm:gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-forest-mid text-xs font-bold text-white shadow-2xs"
            >
              {viewer.displayName.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm font-semibold wrap-anywhere text-foreground">
              {viewer.displayName}
            </span>
            <Badge variant="secondary">{roleLabels[viewer.role]}</Badge>
          </div>
          <form action={signOut}>
            <Button
              variant="outline"
              size="default"
              type="submit"
              className={cn(
                headerFocus,
                'h-auto min-h-12 max-w-full shrink rounded-xl border-border bg-card px-4 py-2 whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
              )}
            >
              Log out
            </Button>
          </form>
        </div>
      </>
    )
  }

  if (viewer.status === 'unconfirmed') {
    return (
      <>
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-subtle/90 p-1 sm:mr-auto"
        >
          <Link
            href="/spaces"
            aria-current={isSpaces ? 'page' : undefined}
            className={cn(navPillClass, isSpaces && activePillClass)}
          >
            Find a Space
          </Link>
        </nav>

        <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto sm:gap-2">
          <Link
            href="/choose-role"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              headerFocus,
              'h-auto min-h-12 rounded-xl border-border bg-card px-4 py-2.5 text-sm font-semibold whitespace-normal text-foreground hover:border-primary/40 hover:bg-surface-subtle',
            )}
          >
            Finish sign-up
          </Link>
          <form action={signOut}>
            <Button
              variant="outline"
              size="default"
              type="submit"
              className={cn(
                headerFocus,
                'h-auto min-h-12 max-w-full shrink rounded-xl border-border bg-card px-4 py-2 whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
              )}
            >
              Log out
            </Button>
          </form>
        </div>
      </>
    )
  }

  if (viewer.status === 'loading') {
    return (
      <>
        <PublicMainNav isSpaces={isSpaces} />
        <div aria-hidden="true" className="flex items-center gap-1.5 sm:ml-auto sm:gap-2">
          <div className="h-12 w-20 rounded-xl bg-surface-subtle/80 motion-safe:animate-pulse" />
          <div className="h-12 w-24 rounded-xl bg-surface-subtle/80 motion-safe:animate-pulse" />
        </div>
      </>
    )
  }

  return (
    <>
      <PublicMainNav isSpaces={isSpaces} />

      <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto sm:gap-2">
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            headerFocus,
            'h-auto min-h-12 min-w-12 rounded-xl px-3 py-2.5 text-sm font-semibold whitespace-normal text-foreground hover:bg-surface-subtle sm:px-4',
          )}
        >
          Log in
        </Link>
        <Link
          href="/register"
          className={cn(
            buttonVariants(),
            headerFocus,
            'h-auto min-h-12 rounded-xl bg-gradient-to-r from-primary to-forest-mid px-4 py-2.5 text-sm font-semibold whitespace-normal text-white shadow-sm hover:from-primary-hover hover:to-forest-deep sm:px-5',
          )}
        >
          Sign up
        </Link>
      </div>
    </>
  )
}

/**
 * Client-side session-aware nav & actions for `SiteHeader`.
 *
 * Keeping the session check on the client lets `SiteHeader` and `PublicLayout`
 * stay cookie-free so `/spaces` (`export const revalidate = 60`) keeps its ISR
 * static cache and `<Link href="/spaces">` prefetching (STORY-08), while starting
 * in `'loading'` avoids flashing Log in / Sign up for signed-in visitors.
 */
export function SiteHeaderNav() {
  const pathname = usePathname()
  const [viewer, setViewer] = useState<HeaderViewer>({ status: 'loading' })
  const [animateFromPortal, setAnimateFromPortal] = useState(false)

  useEffect(() => {
    let frame = 0
    try {
      const origin = sessionStorage.getItem(NAV_TRANSITION_KEY)
      if (origin === 'seeker-to-spaces' || origin === 'host-to-spaces') {
        sessionStorage.removeItem(NAV_TRANSITION_KEY)
        frame = requestAnimationFrame(() => setAnimateFromPortal(true))
      }
    } catch {
      // Ignore storage failures.
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    async function syncViewer(supabase: ReturnType<typeof createClient>) {
      try {
        const nextViewer = await fetchHeaderViewer(supabase)
        if (active) setViewer(nextViewer)
      } catch {
        if (active) setViewer({ status: 'guest' })
      }
    }

    async function init() {
      try {
        const supabase = createClient()
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!session) {
            if (active) setViewer({ status: 'guest' })
            return
          }
          void syncViewer(supabase)
        })
        if (!active) {
          subscription.unsubscribe()
          return
        }
        unsubscribe = () => subscription.unsubscribe()
        await syncViewer(supabase)
      } catch {
        // Missing env vars in unit tests: show guest links.
        if (active) setViewer({ status: 'guest' })
      }
    }

    void init()

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  return (
    <SiteHeaderNavView
      viewer={viewer}
      pathname={pathname}
      animateFromPortal={animateFromPortal}
    />
  )
}
