import Link from 'next/link'
import { redirect } from 'next/navigation'

import { WorqMark } from '@/components/brand/worq-mark'
import { PrimeTopBarViewer } from '@/components/nav/prime-top-bar-viewer'
import { NotificationBell } from '@/components/notifications/notification-bell'
import { getHostNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'

import { HostMobileMenu, HostNav } from './host-nav'
import { HostProfileMenu } from './host-profile-menu'

// Only Hosts reach this portal (D-099); the badge still reads the role from profiles.
const roleLabels = { seeker: 'Seeker', host: 'Host', admin: 'Administrator' } as const

/**
 * Unified Host top bar (STORY-05 design §3.5, STORY-17, D-031, D-100).
 *
 * Matches SeekerTopBar's exact 72px geometry (#f8f9f3 ground, #173c2d ink,
 * 1px hairline border, equal 1280px .wrap edges, 48px touch targets) with
 * Host navigation, light NotificationBell, HostProfileMenu, and mobile drawer.
 */
export async function HostHeader() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // proxy.ts already sends visitors who are not signed in to /login; this is a backstop.
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // The name and role come from the user's own profiles row, never from
  // user_metadata, which a user can rewrite (STORY-03 design §2).
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle()
  // Without their own row there is no identity to trust (design §4.2).
  if (!profile) redirect('/login')
  // Sign-up always sets full_name; an account made another way may have none.
  const displayName = profile.full_name || 'Host account'
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string' &&
    user.user_metadata.avatar_url.length > 0
      ? user.user_metadata.avatar_url
      : null
  const notifications = await getHostNotifications(supabase, user.id)

  return (
    <header className="nav wq-hs-nav">
      <div className="wrap wq-hs-nav__bar">
        <a
          href="#main-content"
          className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-[8px] bg-[#215c3f] px-5 font-medium text-[#f8f9f3] focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
        >
          Skip to content
        </a>

        <Link
          href="/host"
          aria-label="Worq Host dashboard"
          className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-[8px] font-heading text-[20px] leading-none font-medium tracking-[-0.02em] text-[#173c2d] transition-colors hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] sm:text-[22px]"
        >
          <WorqMark className="size-6 shrink-0" />
          <span>Worq</span>
        </Link>

        <HostNav />

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <NotificationBell
            items={notifications}
            portalKey="host"
            align="right"
            tone="light"
          />
          <HostProfileMenu
            displayName={displayName}
            email={user.email ?? null}
            roleLabel={roleLabels[profile.role]}
            avatarUrl={avatarUrl}
          />
          <HostMobileMenu />
        </div>
      </div>
      {/* Lets /spaces open with this bar, not the visitor's bar (PrimeTopBarViewer). */}
      {profile.role === 'host' && (
        <PrimeTopBarViewer
          viewer={{
            status: 'host',
            displayName,
            email: user.email ?? null,
            avatarUrl,
            notifications,
          }}
        />
      )}
    </header>
  )
}
