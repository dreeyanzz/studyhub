import Link from 'next/link'
import { redirect } from 'next/navigation'

import { WorqMark } from '@/components/brand/worq-mark'
import { NotificationBell } from '@/components/notifications/notification-bell'
import { AdminConsoleLink } from '@/components/portal/admin-console-link'
import { buttonVariants } from '@/components/ui/button'
import { getHostNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

import { HostNav } from './host-nav'
import { HostProfileMenu } from './host-profile-menu'

// An Administrator may open this portal too (D-032), so the badge shows the real role.
const roleLabels = { seeker: 'Seeker', host: 'Host', admin: 'Administrator' } as const

/**
 * The Host portal header (STORY-05 design §3.5, STORY-17): Deep Night Pine + Lamp Brass
 * portal chrome with compact notifications bell and circular profile dropdown.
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
  const displayName = profile.full_name || 'Host portal'
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string' &&
    user.user_metadata.avatar_url.length > 0
      ? user.user_metadata.avatar_url
      : null
  const notifications = await getHostNotifications(supabase, user.id)

  return (
    <header className="z-40 px-3 pt-3 pb-1 sm:px-6 lg:sticky lg:top-0 lg:px-8">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-sidebar-border bg-sidebar px-4 py-2.5 text-sidebar-foreground shadow-float">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link
            href="/host"
            aria-label="Worq — Host portal"
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              'h-auto min-h-12 max-w-full shrink gap-2.5 rounded-xl px-2 py-1.5 font-heading text-xl font-bold tracking-[-0.03em] whitespace-normal text-white hover:bg-white/10 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar',
            )}
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-background shadow-2xs"
            >
              <WorqMark className="size-7" />
            </span>
            <span>Worq</span>
          </Link>
          <span aria-hidden="true" className="hidden h-6 w-px bg-white/15 sm:block" />
          <HostNav />
        </div>

        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2.5">
          {/* An Administrator may open this portal (D-032); give them a way back (#481). */}
          {profile.role === 'admin' && <AdminConsoleLink />}
          <NotificationBell items={notifications} portalKey="host" align="right" />
          <HostProfileMenu
            displayName={displayName}
            email={user.email ?? null}
            roleLabel={roleLabels[profile.role]}
            avatarUrl={avatarUrl}
          />
        </div>
      </div>
    </header>
  )
}
