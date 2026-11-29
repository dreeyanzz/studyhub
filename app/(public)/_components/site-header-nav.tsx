'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import { Building2, Compass, History, LayoutDashboard, Search } from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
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
  // A session cookie exists, but getUser() and profiles haven't answered yet. The
  // landing page's section links are hidden here, because proxy.ts sends signed-in
  // visitors from / to their dashboard (STORY-03 design §Route Access Matrix).
  | { status: 'verifying' }
  | { status: 'guest' }
  | { status: 'unconfirmed' }
  | { status: 'confirmed'; role: UserRole; displayName: string }

const navPillClass = cn(
  buttonVariants({ variant: 'ghost' }),
  headerFocus,
  'h-auto min-h-12 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-normal text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-2xs sm:px-3.5',
)

const activePillClass = 'bg-card font-semibold text-foreground shadow-2xs'

const portalNavLinkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  headerFocus,
  'relative isolate h-auto min-h-12 min-w-12 max-w-full rounded-xl px-4 py-2 whitespace-normal wrap-anywhere text-muted-foreground transition-colors duration-200 hover:bg-surface-subtle hover:text-foreground active:scale-[0.98]',
)

const portalNavActiveTextClass =
  'text-primary-foreground hover:bg-transparent hover:text-primary-foreground'

const PILL_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
}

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

function PublicMainNav({ pathname }: { pathname: string | null }) {
  const isLanding = pathname === '/'

  return (
    <nav
      aria-label="Main"
      className="flex flex-wrap items-center gap-0.5 rounded-xl bg-surface-subtle/90 p-1 sm:gap-1"
    >
      <Link
        href="/#how-it-works"
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          headerFocus,
          'h-auto min-h-12 rounded-lg px-2.5 py-2 text-sm whitespace-normal hover:bg-card hover:text-foreground hover:shadow-2xs sm:px-4 sm:py-2.5',
          isLanding
            ? 'font-semibold text-foreground'
            : 'font-medium text-muted-foreground',
        )}
      >
        How it Works
      </Link>
      <Link
        href="/#for-seekers"
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          headerFocus,
          'h-auto min-h-12 rounded-lg px-2.5 py-2 text-sm font-medium whitespace-normal text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-2xs sm:px-4 sm:py-2.5',
        )}
      >
        For Seekers
      </Link>
      <Link
        href="/#for-hosts"
        className={cn(
          buttonVariants({ variant: 'ghost' }),
          headerFocus,
          'h-auto min-h-12 rounded-lg px-2.5 py-2 text-sm font-medium whitespace-normal text-muted-foreground hover:bg-card hover:text-foreground hover:shadow-2xs sm:px-4 sm:py-2.5',
        )}
      >
        For Hosts
      </Link>
    </nav>
  )
}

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

    if (viewer.role === 'seeker' || viewer.role === 'host') {
      const isSeeker = viewer.role === 'seeker'
      const pillInitial = animateFromPortal
        ? { x: isSeeker ? -180 : -110, opacity: 0.75 }
        : false

      return (
        <MotionConfig reducedMotion="user">
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:mr-auto sm:gap-3">
            <span aria-hidden="true" className="hidden h-5 w-px bg-border sm:block" />
            <nav
              aria-label="Main"
              className={cn(
                'flex max-w-full min-w-0 flex-wrap items-center',
                isSeeker ? 'gap-1' : 'gap-1.5',
              )}
            >
              {isSeeker ? (
                <>
                  <Link
                    href="/seeker"
                    onClick={() => markToPortalTransition('spaces-to-seeker')}
                    className={portalNavLinkClass}
                  >
                    <LayoutDashboard aria-hidden="true" className="size-4 shrink-0" />
                    Dashboard
                  </Link>
                  <Link
                    href="/seeker/reservations"
                    onClick={() => markToPortalTransition('spaces-to-seeker')}
                    className={portalNavLinkClass}
                  >
                    <History aria-hidden="true" className="size-4 shrink-0" />
                    My reservations
                  </Link>
                  <Link
                    href="/spaces"
                    aria-current={isSpaces ? 'page' : undefined}
                    className={cn(
                      portalNavLinkClass,
                      isSpaces && portalNavActiveTextClass,
                    )}
                  >
                    {isSpaces && (
                      <motion.span
                        layoutId="seeker-nav-highlight"
                        aria-hidden="true"
                        initial={pillInitial}
                        animate={{ x: 0, opacity: 1 }}
                        transition={PILL_SPRING}
                        className="absolute inset-0 -z-10 rounded-xl bg-primary shadow-sm"
                      />
                    )}
                    <Search aria-hidden="true" className="size-4 shrink-0" />
                    Find a Space
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/host"
                    onClick={() => markToPortalTransition('spaces-to-host')}
                    className={portalNavLinkClass}
                  >
                    <Building2 aria-hidden="true" className="size-4 shrink-0" />
                    Spaces
                  </Link>
                  <Link
                    href="/spaces"
                    aria-current={isSpaces ? 'page' : undefined}
                    className={cn(
                      portalNavLinkClass,
                      isSpaces && portalNavActiveTextClass,
                    )}
                  >
                    {isSpaces && (
                      <motion.span
                        layoutId="host-nav-highlight"
                        aria-hidden="true"
                        initial={pillInitial}
                        animate={{ x: 0, opacity: 1 }}
                        transition={PILL_SPRING}
                        className="absolute inset-0 -z-10 rounded-xl bg-primary shadow-sm"
                      />
                    )}
                    <Compass aria-hidden="true" className="size-4 shrink-0" />
                    Discovery map
                  </Link>
                </>
              )}
            </nav>
          </div>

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
            <LogoutButton
              variant="outline"
              size="default"
              className={cn(
                headerFocus,
                'h-auto min-h-12 max-w-full shrink rounded-xl border-border bg-card px-4 py-2 whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
              )}
            />
          </div>
        </MotionConfig>
      )
    }

    return (
      <>
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-subtle/90 p-1"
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

        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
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
          <LogoutButton
            variant="outline"
            size="default"
            className={cn(
              headerFocus,
              'h-auto min-h-12 max-w-full shrink rounded-xl border-border bg-card px-4 py-2 whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
            )}
          />
        </div>
      </>
    )
  }

  if (viewer.status === 'unconfirmed') {
    return (
      <>
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-surface-subtle/90 p-1"
        >
          <Link
            href="/spaces"
            aria-current={isSpaces ? 'page' : undefined}
            className={cn(navPillClass, isSpaces && activePillClass)}
          >
            Find a Space
          </Link>
        </nav>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
          <LogoutButton
            variant="outline"
            size="default"
            className={cn(
              headerFocus,
              'h-auto min-h-12 max-w-full shrink rounded-xl border-border bg-card px-4 py-2 whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
            )}
          />
        </div>
      </>
    )
  }

  if (viewer.status === 'verifying') {
    return (
      <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <div className="h-12 w-56 max-w-full rounded-xl bg-surface-subtle/80 motion-safe:animate-pulse" />
        <div className="h-12 w-24 rounded-xl bg-surface-subtle/80 motion-safe:animate-pulse" />
      </div>
    )
  }

  if (viewer.status === 'loading') {
    return (
      <>
        <PublicMainNav pathname={pathname} />
        <div aria-hidden="true" className="flex items-center gap-1.5 sm:gap-2">
          <div className="h-12 w-20 rounded-xl bg-surface-subtle/80 motion-safe:animate-pulse" />
          <div className="h-12 w-24 rounded-xl bg-surface-subtle/80 motion-safe:animate-pulse" />
        </div>
      </>
    )
  }

  return (
    <>
      <PublicMainNav pathname={pathname} />

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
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
        // A local cookie read, no network round-trip: drop the guest links at once
        // for a signed-in visitor while the slower checks below run.
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (session && active) {
          setViewer((current) =>
            current.status === 'loading' ? { status: 'verifying' } : current,
          )
        }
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
