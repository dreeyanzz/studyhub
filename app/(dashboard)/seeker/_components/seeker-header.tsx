import Link from 'next/link'
import { redirect } from 'next/navigation'

import { WorqMark } from '@/components/brand/worq-mark'
import { NotificationBell } from '@/components/notifications/notification-bell'
import { AdminConsoleLink } from '@/components/portal/admin-console-link'
import { buttonVariants } from '@/components/ui/button'
import { getSeekerNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

import { SeekerNav } from './seeker-nav'
import { SeekerProfileDialog } from './seeker-profile-dialog'

/**
 * SeekerHeader component (STORY-04, STORY-17): Deep Night Pine + Lamp Brass portal
 * top navigator matching Administrator dashboard chrome, with floating Profile access
 * and Sign out.
 */
export async function SeekerHeader() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // proxy.ts already sends visitors who are not signed in to /login; this is a backstop.
  if (!user) redirect('/login?returnUrl=%2Fseeker')

  // The name comes from the user's own profiles row, which the profile form edits
  // (STORY-04 design §1), never from user_metadata.
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone_number, role')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile) redirect('/login')
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string' &&
    user.user_metadata.avatar_url.length > 0
      ? user.user_metadata.avatar_url
      : null
  const notifications = await getSeekerNotifications(supabase)

  return (
    <header className="z-40 px-3 pt-3 pb-1 sm:px-6 lg:sticky lg:top-0 lg:px-8">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-sidebar-border bg-sidebar px-4 py-2.5 text-sidebar-foreground shadow-float">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link
            href="/seeker"
            aria-label="Worq home"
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
          <SeekerNav />
        </div>

        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2.5">
          {/* An Administrator may open this portal (D-032); give them a way back (#481). */}
          {profile.role === 'admin' && <AdminConsoleLink />}
          <NotificationBell items={notifications} portalKey="seeker" align="right" />
          <SeekerProfileDialog
            profile={{
              full_name: profile.full_name,
              phone_number: profile.phone_number,
              avatar_url: avatarUrl,
            }}
            email={user.email ?? null}
            triggerLabel="Profile"
            variant="header"
          />
        </div>
      </div>
    </header>
  )
}
